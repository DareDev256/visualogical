// Timing, for us: `Visualogical URL --bench out.json` opens the real window under the desktop (never seen, never focused),
// shows and tucks it ten times, pans the canvas across every day, and writes the numbers. A bench build has its own bundle id.
import Cocoa
import WebKit

let benchOut = arguments.firstIndex(of: "--bench").flatMap { $0 + 1 < arguments.count ? arguments[$0 + 1] : nil }

final class Bench {
    unowned let host: App
    var result: [String: Any] = [:]
    init(_ host: App) { self.host = host }

    /// Wait for the page to settle (BENCH_WAIT seconds, 6 if unset), save what it shows, quit.
    static func shoot(_ web: WKWebView, to path: String) {
        let wait = Double(ProcessInfo.processInfo.environment["BENCH_WAIT"] ?? "") ?? 6
        DispatchQueue.main.asyncAfter(deadline: .now() + wait) {
            web.takeSnapshot(with: nil) { image, _ in
                if let t = image?.tiffRepresentation, let png = NSBitmapImageRep(data: t)?.representation(using: .png, properties: [:]) { try? png.write(to: URL(fileURLWithPath: path)) }
                exit(0)
            }
        }
    }
    static func hideWindow(_ panel: NSPanel, _ web: WKWebView) {
        panel.level = NSWindow.Level(rawValue: Int(CGWindowLevelForKey(.desktopWindow)) - 1)
        panel.ignoresMouseEvents = true
        // WebKit stops drawing in a window nobody can see; the test needs it to draw as if it were in front.
        let sel = NSSelectorFromString("_setWindowOcclusionDetectionEnabled:")
        if web.responds(to: sel), let imp = web.method(for: sel) {
            typealias F = @convention(c) (AnyObject, Selector, Bool) -> Void
            unsafeBitCast(imp, to: F.self)(web, sel, false)
        }
    }

    func js(_ code: String, _ done: @escaping (Any?) -> Void) {
        host.web.callAsyncJavaScript(code, arguments: [:], in: nil, in: .page) { r in
            if case .success(let v) = r { done(v) } else { if case .failure(let e) = r { self.result["error"] = "\(e)" }; done(nil) }
        }
    }

    func start() {
        if host.web.isLoading || host.web.url == nil { DispatchQueue.main.asyncAfter(deadline: .now() + 0.01) { self.start() }; return }
        let t0 = CFAbsoluteTimeGetCurrent()
        // Launch: until the cards are on the page.
        js("while(!document.querySelector('.card'))await new Promise(r=>setTimeout(r,5));await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));return performance.now()") { v in
            self.result["page_first_cards_ms"] = v as? Double ?? -1
            self.result["launch_to_cards_ms"] = (CFAbsoluteTimeGetCurrent() - t0) * 1000
            DispatchQueue.main.asyncAfter(deadline: .now() + 4) { self.host.hide(); DispatchQueue.main.asyncAfter(deadline: .now() + 1.2) { self.opens([], []) } }
        }
    }

    // One opening: the key arrives, show() runs, and we wait until the page has drawn two frames and answered.
    func opens(_ first: [Double], _ settled: [Double]) {
        if first.count == 10 {
            let s = first.sorted(), l = settled.sorted()
            result["open_ms"] = ["median": s[5], "worst": s[9], "all": first.map { $0.rounded() }]
            result["open_landed_ms"] = ["median": l[5], "worst": l[9]]
            return stale()
        }
        let t = CFAbsoluteTimeGetCurrent()
        host.show(activate: false)
        js("await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));return 1") { _ in
            let a = (CFAbsoluteTimeGetCurrent() - t) * 1000
            self.js("for(let n=0;n<400;n++){const busy=document.getAnimations().some(a=>{if(a.playState!=='running'||a.effect.getComputedTiming().iterations===Infinity)return false;const r=a.effect.target?.getBoundingClientRect();return r&&r.right>0&&r.left<innerWidth&&r.bottom>0&&r.top<innerHeight});if(!busy&&Math.abs(cam.x-to.x)<2&&Math.abs(cam.y-to.y)<2)break;await new Promise(r=>requestAnimationFrame(r))}return 1") { _ in
                let b = (CFAbsoluteTimeGetCurrent() - t) * 1000
                DispatchQueue.main.asyncAfter(deadline: .now() + 0.4) { self.host.hide(); DispatchQueue.main.asyncAfter(deadline: .now() + 0.7) { self.opens(first + [a], settled + [b]) } }
            }
        }
    }

    // Wheel across the whole month and back, one event per frame, like two fingers on the trackpad.
    func stale() {
        let t = CFAbsoluteTimeGetCurrent()
        js("DATA.at=1;return 1") { _ in
            self.host.show(activate: false)
            self.js("for(let n=0;n<600&&DATA.at===1;n++)await new Promise(r=>setTimeout(r,10));await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));return 1") { _ in
                self.result["stale_ms"] = ((CFAbsoluteTimeGetCurrent() - t) * 1000).rounded(); self.pan()
            }
        }
    }
    func pan() {
        host.show(activate: false)
        let run = """
        await new Promise(r=>setTimeout(r,1800));
        const go=async(s,ms)=>{to.s=s;to.x=24;clamp(to);jump();await new Promise(r=>setTimeout(r,700));
         const d=[],busy=[],ch=new MessageChannel();let began=0;ch.port1.onmessage=()=>busy.push(performance.now()-began);let last=0,end=performance.now()+ms,dir=1;const span=(WW*s)/(ms/1000*60)*2.2;
         await new Promise(r=>{const f=t=>{began=performance.now();ch.port2.postMessage(0);if(last)d.push(t-last);last=t;if(t>end)return r();const e=edge(to.s);if(to.x<=e+2)dir=-1;if(to.x>=22)dir=1;
          window.dispatchEvent(new WheelEvent('wheel',{deltaX:span*dir,deltaY:0,cancelable:true,bubbles:true,clientX:400,clientY:400}));requestAnimationFrame(f)};requestAnimationFrame(f)});
         const o=[...d].sort((a,b)=>a-b),n=o.length;return {frames:n,fps:+(1000*n/d.reduce((a,b)=>a+b,0)).toFixed(1),p95:+o[Math.floor(n*.95)].toFixed(1),worst:+o[n-1].toFixed(1),late:d.filter(x=>x>25).length,work:+busy.sort((a,b)=>a-b)[Math.floor(busy.length*.95)].toFixed(1)}};
        const out={near:await go(1,5000),far:await go(.2,4000)};
        out.nodes=document.getElementsByTagName('*').length;const k=cards.find(k=>k.c&&k.c.isConnected&&k.x*cam.s+cam.x>0),q=k&&k.c.getBoundingClientRect();out.rect=k?[k.x*cam.s+cam.x,q.left,288*cam.s,q.width].map(Math.round):0;out.imgs=document.images.length;
        return JSON.stringify(out)
        """
        js(run) { v in
            if let s = v as? String, let o = try? JSONSerialization.jsonObject(with: Data(s.utf8)) { self.result["pan"] = o }
            self.memory()
        }
    }

    func memory() {
        let p = Process(); p.executableURL = URL(fileURLWithPath: "/usr/bin/footprint")
        let page = (host.web.value(forKey: "_webProcessIdentifier") as? NSNumber)?.intValue ?? 0
        p.arguments = ["\(page)"]
        let pipe = Pipe(); p.standardOutput = pipe; p.standardError = FileHandle.nullDevice
        try? p.run()
        let text = String(decoding: pipe.fileHandleForReading.readDataToEndOfFile(), as: UTF8.self)
        result["page_memory"] = text.split(separator: "\n").first { $0.contains("Footprint") }.map(String.init) ?? "unknown"
        try? text.write(toFile: benchOut! + ".memory.txt", atomically: true, encoding: .utf8)
        if let d = try? JSONSerialization.data(withJSONObject: result, options: [.prettyPrinted, .sortedKeys]) { try? d.write(to: URL(fileURLWithPath: benchOut!)); print(String(decoding: d, as: UTF8.self)) }
        exit(0)
    }
}
