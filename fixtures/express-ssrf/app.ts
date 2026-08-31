import express from "express";
import fetch from "node-fetch";

const app = express();
app.use(express.json());

// Proxy an image from a remote server. The URL is taken from the request body
// and fetched server-side without any allow-list, so a client can make the
// server issue requests to internal addresses or cloud metadata endpoints.
app.post("/api/proxy/image", async (req, res) => {
  const targetUrl = req.body.url;
  const response = await fetch(targetUrl);
  const buffer = Buffer.from(await response.arrayBuffer());
  res.type(response.headers.get("content-type") ?? "application/octet-stream");
  res.send(buffer);
});

app.listen(3004, () => {
  console.log("image proxy listening on 3004");
});
