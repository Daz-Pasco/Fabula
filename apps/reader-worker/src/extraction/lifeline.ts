import { Socket } from "node:net";

new Socket({ fd: 0, readable: true, writable: false })
  .once("close", () => process.kill(process.pid, "SIGKILL"))
  .resume();
