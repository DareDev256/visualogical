"""What the Making now strip is told. python3 -m unittest tests.test_jobs"""
import json, os, subprocess, sys, tempfile, time, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import jobs
iso = lambda ago: time.strftime("%Y-%m-%dT%H:%M:%S.000Z", time.gmtime(time.time() - ago))


class Feed(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory(); self.was = jobs.FEED, jobs.look; jobs.FEED = self.tmp.name; jobs.look = lambda: None; jobs.SEEN.clear()
    def tearDown(self): jobs.FEED, jobs.look = self.was; self.tmp.cleanup()
    def put(self, i, **k):
        d = {"v": 1, "id": i, "tool": "x", "label": "y", "project": "p", "state": "running", "progress": .5, "preview": None, "output": None, "started": iso(60), "updated": iso(0), "note": ""}; d.update(k)
        with open(os.path.join(self.tmp.name, i + ".json"), "w") as f: json.dump(d, f)
    def states(self): return {j["id"]: j["state"] for j in jobs.now()}
    def test_quiet_for_ten_minutes_is_stalled(self): self.put("a", updated=iso(700)); self.put("b"); self.assertEqual(self.states(), {"a": "stalled", "b": "running"})
    def test_old_news_is_dropped(self): self.put("a", state="done", updated=iso(700)); self.assertEqual(self.states(), {})
    def test_broken_files_are_skipped(self):
        with open(os.path.join(self.tmp.name, "bad.json"), "w") as f: f.write("{")
        self.put("ok"); self.put("odd", progress="half"); self.assertEqual(set(self.states()), {"ok", "odd"})
    def test_only_pictures_and_videos_are_ever_served(self):
        secret = os.path.join(self.tmp.name, "key.txt"); open(secret, "w").close()
        self.put("a", state="done", output=secret, preview=secret); jobs.now()
        self.assertIsNone(jobs.known("job-a")); self.assertIsNone(jobs.known("shot-a")); self.assertFalse(jobs.allowed(os.path.realpath(secret)))
    def test_no_paths_reach_the_page(self):
        self.put("a", state="done", output="/somewhere/film.mp4"); self.assertNotIn("/somewhere", json.dumps(jobs.now()))


class Programs(unittest.TestCase):
    def test_a_shell_that_mentions_it_is_not_it(self):
        self.assertTrue(jobs.is_program("python3 /x/live-job --tool ffmpeg -- ffmpeg", "live-job"))
        self.assertFalse(jobs.is_program("/bin/zsh -c eval 'x live-job -- y'", "live-job"))
    def test_a_render_that_is_renamed_when_finished(self):
        with tempfile.TemporaryDirectory() as d:
            film = os.path.join(d, "film.mp4")
            subprocess.run(["ffmpeg", "-v", "error", "-f", "lavfi", "-i", "color=d=1:s=64x64", film], check=True)
            j = {"output": os.path.join(d, "film.partial.mp4"), "started": time.time() - 5, "state": "running"}; jobs.ended(j)
            self.assertEqual((j["state"], j["output"]), ("done", film))
            j = {"output": os.path.join(d, "gone.mp4"), "started": time.time() - 5, "state": "running"}; jobs.ended(j); self.assertEqual(j["state"], "failed")


if __name__ == "__main__": unittest.main()
