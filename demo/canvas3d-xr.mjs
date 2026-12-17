const mode = "immersive-vr";

export async function supportsCanvas3DVR(xr) {
  try { return !!(await xr?.isSessionSupported(mode)); }
  catch { return false; }
}

/** Demo-only adapter. Call enter directly from a user gesture, after checking support. */
export function createCanvas3DXR({xr, renderer, frame, prepare = () => {}, restore = () => {}}) {
  let current = null, disposed = false;
  const manager = renderer.xr;
  const finish = record => {
    if (current !== record) return;
    current = null;
    record.session?.removeEventListener("end", record.onEnd);
    if (!record.prepared) return;
    renderer.setAnimationLoop(null);
    manager.enabled = record.wasEnabled;
    restore();
  };
  return {
    async enter() {
      if (disposed || current || !xr?.requestSession || !manager?.setSession || !renderer.setAnimationLoop) return false;
      const record = {session:null, prepared:false, wasEnabled:manager.enabled, onEnd:null};
      record.onEnd = () => finish(record);
      current = record;
      try {
        const session = await xr.requestSession(mode);
        if (disposed || current !== record) { await session.end(); return false; }
        record.session = session;
        session.addEventListener("end", record.onEnd, {once:true});
        record.prepared = true;
        prepare();
        manager.enabled = true;
        manager.setReferenceSpaceType?.("local");
        await manager.setSession(session);
        if (disposed || current !== record) return false;
        renderer.setAnimationLoop(frame);
        return true;
      } catch (error) {
        try { await record.session?.end(); } catch {}
        finish(record);
        if (!disposed) throw error;
        return false;
      }
    },
    async exit() {
      const record = current;
      if (!record) return;
      if (!record.session) { finish(record); return; }
      try { await record.session.end(); }
      finally { finish(record); }
    },
    async dispose() {
      disposed = true;
      try { await this.exit(); } catch {}
    },
  };
}
