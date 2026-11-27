
// JSONPlaceholder API endpoint
const API_URL = "https://jsonplaceholder.typicode.com";

// Store posts and comments during the current session
let posts = [];
let comments = [];
let commentsLoaded = false;
let busy = false;

// Select HTML elements
const postForm = document.querySelector("#post-form");
const postTitle = document.querySelector("#post-title");
const postBody = document.querySelector("#post-body");
const postsContainer = document.querySelector("#posts-container");
const postCount = document.querySelector("#post-count");
const statusMessage = document.querySelector("#status-message");

// Display loading, success and error messages
function showMessage(message, type) {
    statusMessage.textContent = message;
    statusMessage.className = type;
}

// Prevent multiple requests from running at the same time
function setBusy(value) {
    busy = value;
    postForm.querySelector("button").disabled = value;
}

// Create an HTML element with safe text content
function createElement(tag, className, text) {
    const element = document.createElement(tag);
    element.className = className;
    element.textContent = text;
    return element;
}

// GET request: retrieve all posts and comments
async function getPosts() {
    setBusy(true);
    showMessage("Loading posts and comments...", "loading");

    try {
        const response = await axios.get(`${API_URL}/posts`);
        posts = response.data;

        try {
            const commentResponse = await axios.get(
                `${API_URL}/comments`
            );

            comments = commentResponse.data;
            commentsLoaded = true;

            showMessage(
                `GET successful! Loaded ${posts.length} posts and ${comments.length} comments.`,
                "success"
            );
        } catch (error) {
            showMessage(
                "Posts loaded, but comments could not be retrieved.",
                "error"
            );
        }

        displayPosts();
    } catch (error) {
        showMessage("GET failed. Unable to load posts.", "error");
        console.error(error);
    } finally {
        setBusy(false);
    }
}

// Display all posts on the website
function displayPosts() {
    postsContainer.innerHTML = "";
    postCount.textContent = `${posts.length} Posts`;

    posts.forEach(function (post) {
        const card = document.createElement("article");
        card.className = "post-card";

        const id = createElement(
            "span",
            "post-id",
            post.isNew ? "New Post" : `Post #${post.id}`
        );

        const title = createElement("h3", "", post.title);
        const body = createElement("p", "", post.body);

        const actions = document.createElement("div");
        actions.className = "post-actions";

        // Edit button
        const editButton = createElement(
            "button", "btn-edit", "Edit"
        );

        editButton.addEventListener("click", function () {
            updatePost(post);
        });

        // Delete button
        const deleteButton = createElement(
            "button", "btn-delete", "Delete"
        );

        deleteButton.addEventListener("click", function () {
            deletePost(post);
        });

        // Find the comments belonging to this post
        const postComments = comments.filter(function (comment) {
            return comment.postId === post.id && !post.isNew;
        });

        // Comments button
        const commentsButton = createElement(
            "button",
            "btn-comments",
            `Comments (${postComments.length})`
        );

        const commentsContainer = document.createElement("div");
        commentsContainer.className = "comments-container";
        commentsContainer.hidden = true;

        // Display the comments associated with this post
        if (!commentsLoaded && !post.isNew) {
            commentsContainer.append(
                createElement("p", "", "Comments could not be loaded.")
            );
        } else if (postComments.length === 0) {
            commentsContainer.append(
                createElement("p", "", "No comments available.")
            );
        } else {
            postComments.forEach(function (comment) {
                const commentCard = document.createElement("div");
                commentCard.className = "comment";

                commentCard.append(
                    createElement("h4", "", comment.name),
                    createElement("small", "", comment.email),
                    createElement("p", "", comment.body)
                );

                commentsContainer.appendChild(commentCard);
            });
        }

        // Show or hide comments
        commentsButton.addEventListener("click", function () {
            commentsContainer.hidden = !commentsContainer.hidden;

            commentsButton.textContent = commentsContainer.hidden
                ? `Comments (${postComments.length})`
                : "Hide Comments";
        });

        actions.append(editButton, deleteButton, commentsButton);
        card.append(id, title, body, actions, commentsContainer);
        postsContainer.appendChild(card);
    });
}

// POST request: create a new post
postForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    if (busy) return;

    const title = postTitle.value.trim();
    const body = postBody.value.trim();

    if (!title || !body) {
        showMessage("Please complete both fields.", "error");
        return;
    }

    setBusy(true);
    showMessage("Creating your post...", "loading");

    try {
        const response = await axios.post(`${API_URL}/posts`, {
            title: title,
            body: body,
            userId: 1
        });

        // Add the newly created post to the local list
        posts.unshift({
            ...response.data,
            isNew: true
        });

        displayPosts();
        postForm.reset();

        showMessage(
            `POST successful! Post created. Status: ${response.status}`,
            "success"
        );
    } catch (error) {
        showMessage("POST failed. Unable to create post.", "error");
        console.error(error);
    } finally {
        setBusy(false);
    }
});

// PATCH request: update an existing post
async function updatePost(post) {
    if (busy) return;

    const newTitle = prompt("Edit your post title:", post.title);

    if (newTitle === null) return;

    const newBody = prompt("Edit your post content:", post.body);

    if (newBody === null) return;

    if (!newTitle.trim() || !newBody.trim()) {
        showMessage("Title and content cannot be empty.", "error");
        return;
    }

    const updatedPost = {
        title: newTitle.trim(),
        body: newBody.trim()
    };

    // Newly created posts do not exist permanently on the fake API
    if (post.isNew) {
        Object.assign(post, updatedPost);
        displayPosts();
        showMessage("New post updated locally.", "success");
        return;
    }

    setBusy(true);
    showMessage(`Updating post #${post.id}...`, "loading");

    try {
        const response = await axios.patch(
            `${API_URL}/posts/${post.id}`,
            updatedPost
        );

        Object.assign(post, response.data);
        displayPosts();

        showMessage(
            `PATCH successful! Post #${post.id} updated. Status: ${response.status}`,
            "success"
        );
    } catch (error) {
        showMessage("PATCH failed. Unable to update post.", "error");
        console.error(error);
    } finally {
        setBusy(false);
    }
}

// DELETE request: remove an existing post
async function deletePost(post) {
    if (busy) return;

    const confirmed = confirm(
        "Are you sure you want to delete this post?"
    );

    if (!confirmed) return;

    // Remove newly created posts from the local list
    if (post.isNew) {
        posts = posts.filter(function (item) {
            return item !== post;
        });

        displayPosts();
        showMessage("New post removed locally.", "success");
        return;
    }

    setBusy(true);
    showMessage(`Deleting post #${post.id}...`, "loading");

    try {
        const response = await axios.delete(
            `${API_URL}/posts/${post.id}`
        );

        // Remove the deleted post from the displayed list
        posts = posts.filter(function (item) {
            return item !== post;
        });

        displayPosts();

        showMessage(
            `DELETE successful! Post #${post.id} deleted. Status: ${response.status}`,
            "success"
        );
    } catch (error) {
        showMessage("DELETE failed. Unable to delete post.", "error");
        console.error(error);
    } finally {
        setBusy(false);
    }
}

// Automatically retrieve posts when the page loads
getPosts();
