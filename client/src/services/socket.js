import { io } from "socket.io-client";

// Connect to the TableAtHome backend
const socket = io("http://localhost:3000", {
  autoConnect: false,
});

export default socket;
