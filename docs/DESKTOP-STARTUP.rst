Desktop startup recovery
========================

Version 0.4.1 could exit with ``ERR_FAILED (-2)`` loading its loopback URL when
Chromium's Network Service crashed during initial navigation. The initial loader
awaited one loadURL call, and a stalled navigation could also wait indefinitely.
The old smoke test added ``--no-sandbox`` and tested only the unpacked executable.

Version 0.4.2 retries transient local navigation errors up to three times after
the first attempt, with a ten-second timeout on each navigation. Permission,
file and other non-transient errors are preserved. Closed windows do not reload.

The main process records Network Service exits. If those failures exhaust startup
recovery on Linux, it restarts once with ``--petunya-network-compatibility``.
That option enables Chromium's ``NetworkServiceInProcess2`` feature before app
initialization. It avoids launching the failed network utility process; the
renderer remains sandboxed with context isolation and web security. The second
launch cannot enter another compatibility restart loop. Cookies, player settings
and online campaigns are not deleted or reset.

A separate desktop content-policy bug blocked the meshoptimizer WebAssembly
initialization and embedded data fonts. The policy now allows
``'wasm-unsafe-eval'`` and data fonts while keeping JavaScript ``'unsafe-eval'``
disallowed. The smoke test explicitly compiles a minimal WebAssembly module.

Verification
------------

The desktop regressions exercise transient failures, persistent errors, pending
navigation timeouts, closed windows, feature merging and platform limits.

The packaged smoke runner checks the menu, a bundled GLB, the live service,
WebAssembly, and renderer sandbox preferences. On Linux it also terminates only
the test game's Network Service during first navigation, then requires a retry
and a successfully rendered menu. Compatibility mode must have no separate
network utility. The actual AppImage is run through its AppRun launcher using
extract-and-run, which does not require a FUSE installation on the CI runner.

The CI-only AppArmor profiles allow user namespaces for the test binary, extracted
AppImage binary and AppRun's unshare probe. No user-machine policy is changed.
Reports and screenshots are retained under ignored ``artifacts/desktop``.

The supplied 0.4.1 file matched its published SHA-256. A fresh isolated launch did
not naturally reproduce the user's crash; terminating the test network utility
reproduced its error and stalled-navigation path. That distinction remains in the
record: fault-injection recovery is verified, not a claim to have identified the
underlying driver, kernel or profile condition that terminated the user's helper.
