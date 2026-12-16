"""live-job must never change what a command does. python3 -m unittest tests.test_live_job"""
import glob, importlib.machinery, importlib.util, json, os, signal, subprocess, sys, tempfile, time, unittest

PATH = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "live-job")
loader = importlib.machinery.SourceFileLoader("live_job", PATH); loader_spec = importlib.util.spec_from_loader("live_job", loader)
live_job = importlib.util.module_from_spec(loader_spec); sys.dont_write_bytecode = True; loader.exec_module(live_job)


class Run(unittest.TestCase):
    def setUp(self):
        self.dir = tempfile.TemporaryDirectory(); self.feed = os.path.join(self.dir.name, "feed")
        self.env = dict(os.environ, LIVE_JOBS=self.feed); self.env.pop("LIVE_JOB", None)
    def tearDown(self): self.dir.cleanup()
    def go(self, *a, **k): return subprocess.run([sys.executable, PATH, *a], env=k.pop("env", self.env), capture_output=True, timeout=60, **k)
    def job(self):
        with open(glob.glob(self.feed + "/*.json")[0]) as f: return json.load(f)

    def test_output_and_exit_code_pass_through(self):
        r = self.go("--", "sh", "-c", "printf 'a\\rb\\377'; printf err >&2; exit 7")
        self.assertEqual((r.returncode, r.stdout, r.stderr), (7, b"a\rb\xff", b"err"))
        self.assertEqual(self.job()["state"], "failed")
    def test_stdin_reaches_the_command(self): self.assertEqual(self.go("--", "cat", input=b"hello").stdout, b"hello")
    def test_missing_command(self): self.assertEqual(self.go("--", "no-such-thing-here").returncode, 127); self.assertEqual(self.job()["state"], "failed")
    def test_feed_cannot_be_written(self):
        r = self.go("--", "echo", "fine", env=dict(self.env, LIVE_JOBS="/dev/null/x")); self.assertEqual((r.returncode, r.stdout), (0, b"fine\n"))
    def test_inside_another_job_there_is_one_entry(self):
        self.go("--", sys.executable, PATH, "--", "echo", "x"); self.assertEqual(len(glob.glob(self.feed + "/*.json")), 1)
    def test_terminate_is_passed_on(self):
        p = subprocess.Popen([sys.executable, PATH, "--", "sleep", "30"], env=self.env); time.sleep(1); p.terminate()
        self.assertEqual(p.wait(10), -signal.SIGTERM); self.assertEqual(self.job()["state"], "failed")
    def test_the_fields_are_the_agreed_ones(self):
        self.go("--tool", "x", "--label", "y", "--out", "/tmp/z.png", "--", "true")
        self.assertEqual(list(self.job()), ["v", "id", "tool", "label", "project", "state", "progress", "preview", "output", "started", "updated", "note"])


class Peek(unittest.TestCase):
    def same(self, *cmd): self.assertEqual(live_job.peek(list(cmd), "/p.jpg"), list(cmd))
    def setUp(self): self.real = live_job.has_video; live_job.has_video = lambda p: not p.endswith((".mp3", ".wav"))
    def tearDown(self): live_job.has_video = self.real
    def test_adds_a_picture_to_a_plain_encode(self): self.assertIn("/p.jpg", live_job.peek(["ffmpeg", "-i", "a.mov", "-vf", "scale=2:2", "b.mp4"], "/p.jpg"))
    def test_never_answers_the_overwrite_question(self): self.assertNotIn("-y", live_job.peek(["ffmpeg", "-i", "a.mov", "b.mp4"], "/p.jpg"))
    def test_leaves_alone_what_it_is_not_sure_of(self):
        self.same("ffmpeg", "-loop", "1", "-i", "a.png", "-i", "b.mp3", "-shortest", "o.mp4")     # would never end
        self.same("ffmpeg", "-i", "a.mp3", "o.mp4")                                              # no video: would fail
        self.same("ffmpeg", "-i", "a.mov", "-c", "copy", "o.mp4")
        self.same("ffmpeg", "-i", "a.mov", "one.mp4", "two.mp4")
        self.same("ffmpeg", "-i", "a.mov", "-frames:v", "1", "o.mp4")
        self.same("ffmpeg", "-i", "a.mov", "o.wav")
        self.same("ffmpeg", "-i", "a.mov", "-filter_complex", "[0:a]volume=2[a]", "-map", "0:v", "-map", "[a]", "o.mp4")
        self.same("npx", "remotion", "render", "o.mp4")


class Numbers(unittest.TestCase):
    class Fake:
        def save(self, force=True, **n): self.p = n.get("progress")
    def read(self, cmd, *lines):
        j = self.Fake(); j.p = None; r = live_job.Reader(j, cmd)
        for l in lines: r.feed(l.encode() + b"\r")
        return j.p
    def test_ffmpeg(self): self.assertEqual(self.read(["ffmpeg", "-i", "a", "b"], "  Duration: 00:00:10.00, start", "frame=1 time=00:00:05.00 x"), .5)
    def test_ffmpeg_stated_length(self): self.assertEqual(self.read(["ffmpeg", "-i", "a", "-t", "4", "b"], "  Duration: 00:00:10.00, start", "time=00:00:01.00 x"), .25)
    def test_joined_clips_have_no_number(self): self.assertIsNone(self.read(["ffmpeg", "-i", "a", "-i", "c", "-lavfi", "concat=n=2", "b"], "  Duration: 00:00:10.00", "time=00:00:05.00"))
    def test_remotion(self): self.assertEqual(self.read(["npx"], "Rendered 50/100, time remaining: 3s"), .45)
    def test_anything_else_has_no_number(self): self.assertIsNone(self.read(["x"], "page 3/4", "50% done"))


if __name__ == "__main__": unittest.main()
