import "dotenv/config";
import app from "./app";
import { connect } from "./store";

const port = Number(process.env.PORT || 9000);
connect().then(() => {
  app.listen(port, process.env.HOST || "localhost", () => console.log("HoldMySeat API listening on port " + port));
}).catch(error => {
  console.error("Could not start storage", error.message);
  process.exitCode = 1;
});
