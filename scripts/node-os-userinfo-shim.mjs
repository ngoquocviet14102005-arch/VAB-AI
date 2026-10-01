import os from "node:os";

// Node 24 can surface uv_os_get_passwd/ENOMEM in restricted Windows sessions.
// Drizzle Kit/tsx only needs a stable username for its temporary directory name.
try {
  os.userInfo();
} catch {
  os.userInfo = () => ({
    username: process.env.USERNAME ?? "vab-developer",
    uid: -1,
    gid: -1,
    shell: null,
    homedir: process.env.USERPROFILE ?? process.cwd()
  });
}
