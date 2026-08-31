import express from "express";

const app = express();

// Greet a user by name. The name comes straight from the query string and is
// interpolated into an HTML response without any escaping, so a crafted value
// can inject arbitrary script into the page.
app.get("/greet", (req, res) => {
  const name = String(req.query.name ?? "guest");
  res.type("html").send(`<h1>Hello, ${name}!</h1>`);
});

app.listen(3002, () => {
  console.log("greeting service listening on 3002");
});
