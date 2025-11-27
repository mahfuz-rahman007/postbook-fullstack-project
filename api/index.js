const express = require("express");
const mysql = require("mysql2");
const port = 5000;
const cors = require("cors");

const app = express();

app.use(cors()); // for CORS issues
app.use(express.json()); // for converting the data from json string object to normal js object

//create connection with MySql server
const db = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "111111",
  database: "postbook",
});

db.connect((err) => {
  if (err) {
    console.log("Error Connecting to the database: ", err);
    throw err;
  }
  console.log("MySql server connected...");
});

//register a new user
app.post("/register", (req, res) => {
  const { userName, password, userImage } = req.body;

  // Check if user already exists
  const checkUserSql = `SELECT user_id FROM users WHERE user_name = ?`;
  db.query(checkUserSql, [userName], (err, existingUser) => {
    if (err) {
      console.log("Error checking user in database: ", err);
      return res.status(500).send({ error: "Database error" });
    }

    if (existingUser.length > 0) {
      return res.status(400).send({ error: "Username already exists" });
    }

    // Insert new user
    const registerSql = `INSERT INTO users (user_name, user_password, user_image) VALUES (?, ?, ?)`;
    db.query(registerSql, [userName, password, userImage], (err, result) => {
      if (err) {
        console.log("Error registering user: ", err);
        return res.status(500).send({ error: "Error registering user" });
      }

      res.send({
        user_id: result.insertId,
        user_name: userName,
        user_image: userImage,
      });
    });
  });
});

//get a user information
// we have used post request to "get" data here because of security issues with password field
app.post("/getUserInfo", (req, res) => {
  console.log(req.body);
  const { userName, password } = req.body;

  const getUserInfoSql = `SELECT user_id, user_name, user_image FROM users WHERE users.user_name = ? AND users.user_password = ?`;
  let query = db.query(getUserInfoSql, [userName, password], (err, result) => {
    if (err) {
      console.log("Error getting user info from the database: ", err);
      throw err;
    }

    // console.log(result);
    res.send(result);
  });
});

app.get("/getPosts", (req, res) => {
  let sqlForPosts =
    "SELECT posts.post_id, posts.posted_user_id, users.user_name AS posted_user_name, users.user_image AS user_image, posts.posted_time, posts.post_text, posts.post_image_url FROM posts INNER JOIN users ON posts.posted_user_id = users.user_id ORDER BY posts.posted_time DESC";
  let query = db.query(sqlForPosts, (err, results) => {
    if (err) {
      console.log("Error Connecting to the database: ", err);
      throw err;
    }

    //sending data to front end
    res.send(results);
  });
});

//adding a new post
app.post("/addNewPost", (req, res) => {
  const { postedUserId, postedTime, postText, postImageUrl } = req.body;

  const addNewPostsql = `INSERT INTO posts (posted_user_id, posted_time, post_text, post_image_url) VALUES (?,?,?,?)`;

  let query = db.query(
    addNewPostsql,
    [postedUserId, postedTime, postText, postImageUrl],
    (err, result) => {
      if (err) {
        console.log("Error adding post to the database: ", err);
        throw err;
      }

      res.send(result);
    }
  );
});

app.get("/getcomments/:postId", (req, res) => {
  let id = parseInt(req.params.postId);

  console.log("gettting comments for post id no: ", id);

  let sqlForComment = `SELECT comments.comment_of_post_id, users.user_name AS commented_user_name, users.user_image AS commented_user_image, comments.comment_of_user_id, comments.comment_time, comments.comment_text FROM comments INNER JOIN users ON users.user_id = comments.comment_of_user_id WHERE comments.comment_of_post_id = ${id} ORDER BY comments.comment_time ASC`;

  let query = db.query(sqlForComment, (err, comments) => {
    if (err) {
      console.log("Error Connecting to the database: ", err);
      throw err;
    }

    // console.log(comments);
    res.send(comments);
  });
});

//adding a new comment
app.post("/postComment", (req, res) => {
  const { commentOfPostId, commentOfUserId, commentTime, commentText } =
    req.body;
  let postCommentSql = `INSERT INTO comments(comment_of_post_id, comment_of_user_id, comment_time, comment_text) VALUES (?, ?, ?, ?)`;
  let query = db.query(
    postCommentSql,
    [commentOfPostId, commentOfUserId, commentTime, commentText],
    (err, result) => {
      if (err) {
        console.log("Error adding comment to the database: ", err);
        throw err;
      }
      res.send(result);
    }
  );
});

//delete a post (only by author)
app.delete("/deletePost/:postId", (req, res) => {
  const postId = parseInt(req.params.postId);
  const { userId } = req.body;

  // First verify the user is the author
  const checkAuthorSql = `SELECT posted_user_id FROM posts WHERE post_id = ?`;
  db.query(checkAuthorSql, [postId], (err, result) => {
    if (err) {
      console.log("Error checking post author: ", err);
      return res.status(500).send({ error: "Database error" });
    }

    if (result.length === 0) {
      return res.status(404).send({ error: "Post not found" });
    }

    if (result[0].posted_user_id !== userId) {
      return res.status(403).send({ error: "Not authorized to delete this post" });
    }

    // Delete comments first, then delete the post
    const deleteCommentsSql = `DELETE FROM comments WHERE comment_of_post_id = ?`;
    db.query(deleteCommentsSql, [postId], (err) => {
      if (err) {
        console.log("Error deleting comments: ", err);
        return res.status(500).send({ error: "Error deleting comments" });
      }

      const deletePostSql = `DELETE FROM posts WHERE post_id = ?`;
      db.query(deletePostSql, [postId], (err, result) => {
        if (err) {
          console.log("Error deleting post: ", err);
          return res.status(500).send({ error: "Error deleting post" });
        }

        res.send({ success: true, message: "Post deleted successfully" });
      });
    });
  });
});

//edit a post (only by author)
app.put("/editPost/:postId", (req, res) => {
  const postId = parseInt(req.params.postId);
  const { userId, postText, postImageUrl } = req.body;

  // First verify the user is the author
  const checkAuthorSql = `SELECT posted_user_id FROM posts WHERE post_id = ?`;
  db.query(checkAuthorSql, [postId], (err, result) => {
    if (err) {
      console.log("Error checking post author: ", err);
      return res.status(500).send({ error: "Database error" });
    }

    if (result.length === 0) {
      return res.status(404).send({ error: "Post not found" });
    }

    if (result[0].posted_user_id !== userId) {
      return res.status(403).send({ error: "Not authorized to edit this post" });
    }

    // Update the post
    const updatePostSql = `UPDATE posts SET post_text = ?, post_image_url = ? WHERE post_id = ?`;
    db.query(updatePostSql, [postText, postImageUrl, postId], (err, result) => {
      if (err) {
        console.log("Error updating post: ", err);
        return res.status(500).send({ error: "Error updating post" });
      }

      res.send({ success: true, message: "Post updated successfully" });
    });
  });
});

app.listen(port, () => {
  console.log(`server started on port ${port}`);
});
