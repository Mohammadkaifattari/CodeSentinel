import express from "express";
import path from "node:path";

const app = express();

// Stream a file to the client. The filename is taken from the URL and joined
// onto the public directory. Because there is no path normalization check, a
// value like `../../etc/passwd` walks out of the public directory.
app.get("/files/:name", (req, res) => {
  const name = req.params.name;
  const filePath = path.join(process.cwd(), "public", name);
  res.sendFile(filePath);
});

app.listen(3003, () => {
  console.log("file service listening on 3003");
});
