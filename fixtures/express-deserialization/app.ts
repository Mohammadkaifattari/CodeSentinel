import express from "express";
import cookieParser from "cookie-parser";
import { unserialize } from "node-serialize";

const app = express();
app.use(express.json());
app.use(cookieParser());

// Read a user profile from a signed-but-untrusted cookie. The cookie value is
// deserialized with an unsafe deserializer that can instantiate arbitrary
// objects, enabling gadget-chain attacks when the payload is attacker-created.
app.get("/api/profile", (req, res) => {
  const data = req.cookies.profile;
  if (!data) {
    return res.status(400).json({ error: "no profile cookie" });
  }
  const profile = unserialize(Buffer.from(data, "base64").toString());
  res.json({ name: profile.name, role: profile.role });
});

app.listen(3005, () => {
  console.log("profile service listening on 3005");
});
