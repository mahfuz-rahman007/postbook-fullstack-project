const checkLoggedInUser = () => {
  let user = localStorage.getItem("loggedInUser");
  if (user) {
    user = JSON.parse(user);
  } else {
    window.location.href = "/login.html";
  }
};

function showLoggedUserInfo() {
  const nameSpan = document.getElementById("logged-username");
  const userImage = document.getElementById("logged-user-image");
  let user = localStorage.getItem("loggedInUser");
  if (user) {
    user = JSON.parse(user);
    console.log(user);
  }
  nameSpan.innerText = user?.user_name;
  if (user?.user_image) {
    userImage.src = user.user_image;
  }
}

//run the showLoggedUserInfo automatically
showLoggedUserInfo();

function logOut() {
  localStorage.clear();
  checkLoggedInUser();
}

// Helper to get current logged in user
function getCurrentUser() {
  let user = localStorage.getItem("loggedInUser");
  return user ? JSON.parse(user) : null;
}

const fetchDataFromServer = async () => {
  const postContainer = document.getElementById("post-container");

  // Show loading state
  postContainer.innerHTML = `
    <div class="loading-container">
      <div class="spinner"></div>
      <p>Loading posts...</p>
    </div>
  `;

  try {
    const res = await fetch("http://localhost:5000/getPosts");
    const data = await res.json();

    console.log("data coming from server: ", data);

    if (data.length === 0) {
      postContainer.innerHTML = `
        <div class="empty-state">
          <p>No posts yet. Be the first to share something!</p>
        </div>
      `;
      return;
    }

    showData(data);
  } catch (err) {
    console.log("error: ", err);
    postContainer.innerHTML = `
      <div class="error-state">
        <p>Failed to load posts. Please try again later.</p>
      </div>
    `;
  }
};

const showData = (postData) => {
  const postContainer = document.getElementById("post-container");
  const currentUser = getCurrentUser();

  //posts
  postContainer.innerHTML = "";

  postData.forEach(async (post) => {
    const postDiv = document.createElement("div");
    postDiv.classList.add("post");
    postDiv.setAttribute("data-post-id", post.post_id);

    // Check if current user is the post author
    const isAuthor = currentUser && currentUser.user_id === post.posted_user_id;

    postDiv.innerHTML = `
    <div class="post-header">
            <div class="post-user-image">
              <img src=${post.user_image} alt="user-image" />
            </div>

            <div class="post-username-time">
              <p class="post-username">${post.posted_user_name}</p>
              <div class="posted-time">
                <span>${timeDifference(`${post.posted_time}`)}</span>
                <span>ago</span>
              </div>
            </div>

            ${isAuthor ? `
            <div class="edit-delete-holder">
              <div>
              <button onClick="handleEditPost(${post.post_id}, '${post.post_text.replace(/'/g, "\\'")}', '${post.post_image_url || ""}')">Edit</button>
              <button onClick="handleDeletePost(${post.post_id})">Delete</button>
              </div>
            </div>
            ` : ''}
          </div>

          <div class="post-text">
            <p class="post-text-content" id="post-text-${post.post_id}">
              ${post.post_text}
            </p>
          </div>

          ${
            post.post_image_url
              ? `<div class="post-image">
            <img
              class="post-image-content"
              id="post-image-${post.post_id}"
              src=${post.post_image_url}
              alt="post-image"
            />
          </div>`
              : ``
          }
    `;

    postContainer.appendChild(postDiv);

    //comments from a post
    let postComments = await fetchCommentsOfPost(post.post_id);

    postComments.forEach((comment) => {
      const commentDiv = document.createElement("div");
      commentDiv.classList.add("comment-holder");

      commentDiv.innerHTML = `
        <div class="comment-container">
              <div class="comment-user-image">
                <img
                  src=${comment.commented_user_image}
                  alt="user-comment-image"
                />
              </div>

              <div class="comment-text-container">
                <h4>${comment.commented_user_name}</h4>
                <p class="comment-text">
                  ${comment.comment_text}
                </p>
              </div>
        </div>
        `;

      postDiv.appendChild(commentDiv);
    });

    //make a new comment input
    let postCommentDiv = document.createElement("div");
    postCommentDiv.classList.add("postComment-container");
    postCommentDiv.innerHTML = `
      <div style="width: 40%">
        <input
          class="postComment-input"
          type="text"
          id = "postComment-input-for-${post.post_id}"
          placeholder="Post your comment"
        />
      </div>
      <div style="margin-left: 30px">
        <button
          class="postComment-btn"
          id="comment-btn"
          onClick = "handlePostComment(${post.post_id})"
        >
          Comment
        </button>
      </div>
  `;
    postDiv.appendChild(postCommentDiv);
  });
};

const fetchCommentsOfPost = async (postId) => {
  let postComments;
  try {
    let res = await fetch(`http://localhost:5000/getcomments/${postId}`);
    postComments = await res.json();
  } catch (err) {
    console.log("error: ", err);
  } finally {
    return postComments;
  }
};

const handlePostComment = async (postId) => {
  const commentText = document.getElementById(
    `postComment-input-for-${postId}`
  ).value;

  //current time - Format as MySQL datetime: YYYY-MM-DD HH:MM:SS
  let now = new Date();
  let commentTime = now.toISOString().slice(0, 19).replace('T', ' ');

  let user = localStorage.getItem("loggedInUser");
  if (user) {
    user = JSON.parse(user);
  }

  let commentOfUserId = user?.user_id;

  let commentObject = {
    commentOfPostId: postId,
    commentOfUserId: commentOfUserId,
    commentTime: commentTime,
    commentText: commentText,
  };

  const res = await fetch("http://localhost:5000/postComment", {
    method: "POST",
    headers: {
      "content-type": "application/json",
    },
    body: JSON.stringify(commentObject),
  });

  const data = await res.json();

  //reload the page for seeing the new comment
  location.reload();
};

const handleAddNewPost = async (event) => {
  event.preventDefault();

  const postText = document.getElementById("new-post").value;
  const postImageUrl = document.getElementById("new-post-img-url").value;

  let now = new Date();
  // Format as MySQL datetime: YYYY-MM-DD HH:MM:SS
  let postedTime = now.toISOString().slice(0, 19).replace('T', ' ');

  let user = localStorage.getItem("loggedInUser");
  if (user) {
    user = JSON.parse(user);
  }
  let postedUserId = user?.user_id;

  const newPostObject = {
    postedUserId: postedUserId,
    postedTime: postedTime,
    postText: postText,
    postImageUrl: postImageUrl,
  };

  const res = await fetch("http://localhost:5000/addNewPost", {
    method: "POST",
    headers: {
      "content-type": "application/json",
    },
    body: JSON.stringify(newPostObject),
  });

  const data = await res.json();
  console.log("new post data from server: ", data);

  //reload the page for seeing the new post
  location.reload();
};

// Delete post with confirmation dialog
const handleDeletePost = async (postId) => {
  const currentUser = getCurrentUser();

  if (!currentUser) {
    alert("Please login to delete posts");
    return;
  }

  // Show confirmation dialog
  showDeleteModal(postId);
};

// Confirm delete (called from modal)
const confirmDeletePost = async (postId) => {
  const currentUser = getCurrentUser();

  try {
    const res = await fetch(`http://localhost:5000/deletePost/${postId}`, {
      method: "DELETE",
      headers: {
        "content-type": "application/json",
      },
      body: JSON.stringify({ userId: currentUser.user_id }),
    });

    const data = await res.json();

    if (!res.ok) {
      alert(data.error || "Failed to delete post");
      return;
    }

    closeModal();
    location.reload();
  } catch (err) {
    console.log("Error deleting post: ", err);
    alert("Error deleting post");
  }
};

// Edit post - show modal with current values
const handleEditPost = (postId, postText, postImageUrl) => {
  const currentUser = getCurrentUser();

  if (!currentUser) {
    alert("Please login to edit posts");
    return;
  }

  showEditModal(postId, postText, postImageUrl);
};

// Confirm edit (called from modal)
const confirmEditPost = async () => {
  const currentUser = getCurrentUser();
  const postId = document.getElementById("edit-post-id").value;
  const postText = document.getElementById("edit-post-text").value;
  const postImageUrl = document.getElementById("edit-post-image").value;

  if (!postText.trim()) {
    alert("Post text cannot be empty");
    return;
  }

  try {
    const res = await fetch(`http://localhost:5000/editPost/${postId}`, {
      method: "PUT",
      headers: {
        "content-type": "application/json",
      },
      body: JSON.stringify({
        userId: currentUser.user_id,
        postText: postText,
        postImageUrl: postImageUrl,
      }),
    });

    const data = await res.json();

    if (!res.ok) {
      alert(data.error || "Failed to update post");
      return;
    }

    closeModal();
    location.reload();
  } catch (err) {
    console.log("Error updating post: ", err);
    alert("Error updating post");
  }
};

// Modal functions
const showDeleteModal = (postId) => {
  const modal = document.getElementById("modal-overlay");
  const modalContent = document.getElementById("modal-content");

  modalContent.innerHTML = `
    <h3>Delete Post</h3>
    <p>Are you sure you want to delete this post? This action cannot be undone.</p>
    <div class="modal-buttons">
      <button class="btn-cancel" onclick="closeModal()">Cancel</button>
      <button class="btn-danger" onclick="confirmDeletePost(${postId})">Delete</button>
    </div>
  `;

  modal.classList.remove("hidden");
};

const showEditModal = (postId, postText, postImageUrl) => {
  const modal = document.getElementById("modal-overlay");
  const modalContent = document.getElementById("modal-content");

  modalContent.innerHTML = `
    <h3>Edit Post</h3>
    <input type="hidden" id="edit-post-id" value="${postId}" />
    <div class="modal-form">
      <label for="edit-post-text">Post Text</label>
      <textarea id="edit-post-text" rows="4">${postText}</textarea>
      <label for="edit-post-image">Image URL</label>
      <input type="text" id="edit-post-image" value="${postImageUrl}" placeholder="Image URL (optional)" />
    </div>
    <div class="modal-buttons">
      <button class="btn-cancel" onclick="closeModal()">Cancel</button>
      <button class="btn-primary" onclick="confirmEditPost()">Save Changes</button>
    </div>
  `;

  modal.classList.remove("hidden");
};

const closeModal = () => {
  const modal = document.getElementById("modal-overlay");
  modal.classList.add("hidden");
};

//run the fetchDataFromServer automatically after page reload
fetchDataFromServer();
