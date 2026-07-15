import { useEffect, useState } from "react";
import {
  BrowserRouter,
  Link,
  Navigate,
  Route,
  Routes,
  useNavigate,
  useParams
} from "react-router-dom";

import { apiRequest } from "./api";
import { AuthProvider, useAuth } from "./AuthContext";

function Navbar() {
  const { user, logout } = useAuth();

  return (
    <nav className="navbar">
      <Link to="/" className="brand">
        BlogSpace
      </Link>

      <div>
        {user ? (
          <>
            <Link to="/dashboard">Dashboard</Link>
            <Link to="/create">New Post</Link>
            <button onClick={logout}>Logout</button>
          </>
        ) : (
          <>
            <Link to="/login">Login</Link>
            <Link to="/signup">Signup</Link>
          </>
        )}
      </div>
    </nav>
  );
}

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return <p>Loading...</p>;
  }

  return user ? children : <Navigate to="/login" replace />;
}

function Home() {
  const [posts, setPosts] = useState([]);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");

  async function loadPosts(value = "") {
    try {
      const data = await apiRequest(
        `/posts${value ? `?search=${encodeURIComponent(value)}` : ""}`
      );

      setPosts(data);
    } catch (error) {
      setError(error.message);
    }
  }

  useEffect(() => {
    loadPosts();
  }, []);

  function submitSearch(event) {
    event.preventDefault();
    loadPosts(search);
  }

  return (
    <main className="container">
      <h1>Latest Posts</h1>

      <form onSubmit={submitSearch} className="search-form">
        <input
          placeholder="Search posts..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <button>Search</button>
      </form>

      {error && <p className="error">{error}</p>}

      <div className="post-grid">
        {posts.map((post) => (
          <article className="card" key={post._id}>
            <h2>
              <Link to={`/posts/${post._id}`}>{post.title}</Link>
            </h2>

            <p className="muted">
              By {post.author?.name} · {post.category}
            </p>

            <p>
              {post.content.substring(0, 160)}
              {post.content.length > 160 ? "..." : ""}
            </p>

            <Link to={`/posts/${post._id}`}>Read more</Link>
          </article>
        ))}
      </div>
    </main>
  );
}

function PostDetails() {
  const { id } = useParams();
  const [post, setPost] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    apiRequest(`/posts/${id}`)
      .then(setPost)
      .catch((error) => setError(error.message));
  }, [id]);

  if (error) {
    return <main className="container error">{error}</main>;
  }

  if (!post) {
    return <main className="container">Loading...</main>;
  }

  return (
    <main className="container">
      <article className="single-post">
        <h1>{post.title}</h1>
        <p className="muted">
          By {post.author?.name} · {post.category}
        </p>
        <div className="post-content">{post.content}</div>
      </article>
    </main>
  );
}

function AuthPage({ mode }) {
  const isLogin = mode === "login";
  const { user, login, register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: ""
  });

  const [error, setError] = useState("");

  if (user) {
    return <Navigate to="/" replace />;
  }

  function updateField(event) {
    setForm({
      ...form,
      [event.target.name]: event.target.value
    });
  }

  async function submit(event) {
    event.preventDefault();
    setError("");

    try {
      if (isLogin) {
        await login(form.email, form.password);
      } else {
        await register(form.name, form.email, form.password);
      }

      navigate("/");
    } catch (error) {
      setError(error.message);
    }
  }

  return (
    <main className="container small-container">
      <h1>{isLogin ? "Login" : "Create Account"}</h1>

      <form onSubmit={submit} className="form">
        {!isLogin && (
          <input
            name="name"
            placeholder="Name"
            value={form.name}
            onChange={updateField}
            required
          />
        )}

        <input
          name="email"
          type="email"
          placeholder="Email"
          value={form.email}
          onChange={updateField}
          required
        />

        <input
          name="password"
          type="password"
          placeholder="Password"
          value={form.password}
          onChange={updateField}
          minLength="6"
          required
        />

        {error && <p className="error">{error}</p>}

        <button type="submit">
          {isLogin ? "Login" : "Signup"}
        </button>
      </form>
    </main>
  );
}

function PostForm({ editing = false }) {
  const { id } = useParams();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    title: "",
    content: "",
    category: "General",
    status: "published"
  });

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(editing);

  useEffect(() => {
    if (!editing) return;

    apiRequest("/posts/mine")
      .then((posts) => {
        const post = posts.find((item) => item._id === id);

        if (!post) {
          throw new Error("Post not found");
        }

        setForm({
          title: post.title,
          content: post.content,
          category: post.category,
          status: post.status
        });
      })
      .catch((error) => setError(error.message))
      .finally(() => setLoading(false));
  }, [editing, id]);

  function updateField(event) {
    setForm({
      ...form,
      [event.target.name]: event.target.value
    });
  }

  async function submit(event) {
    event.preventDefault();
    setError("");

    try {
      await apiRequest(editing ? `/posts/${id}` : "/posts", {
        method: editing ? "PUT" : "POST",
        body: JSON.stringify(form)
      });

      navigate("/dashboard");
    } catch (error) {
      setError(error.message);
    }
  }

  if (loading) {
    return <main className="container">Loading...</main>;
  }

  return (
    <main className="container small-container">
      <h1>{editing ? "Edit Post" : "Create Post"}</h1>

      <form onSubmit={submit} className="form">
        <input
          name="title"
          placeholder="Post title"
          value={form.title}
          onChange={updateField}
          required
        />

        <input
          name="category"
          placeholder="Category"
          value={form.category}
          onChange={updateField}
        />

        <select
          name="status"
          value={form.status}
          onChange={updateField}
        >
          <option value="published">Published</option>
          <option value="draft">Draft</option>
        </select>

        <textarea
          name="content"
          placeholder="Write your post..."
          rows="12"
          value={form.content}
          onChange={updateField}
          required
        />

        {error && <p className="error">{error}</p>}

        <button type="submit">
          {editing ? "Update Post" : "Create Post"}
        </button>
      </form>
    </main>
  );
}

function Dashboard() {
  const [posts, setPosts] = useState([]);
  const [error, setError] = useState("");

  async function loadPosts() {
    try {
      const data = await apiRequest("/posts/mine");
      setPosts(data);
    } catch (error) {
      setError(error.message);
    }
  }

  useEffect(() => {
    loadPosts();
  }, []);

  async function deletePost(id) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this post?"
    );

    if (!confirmed) return;

    try {
      await apiRequest(`/posts/${id}`, {
        method: "DELETE"
      });

      setPosts(posts.filter((post) => post._id !== id));
    } catch (error) {
      setError(error.message);
    }
  }

  return (
    <main className="container">
      <h1>My Posts</h1>

      {error && <p className="error">{error}</p>}

      {posts.length === 0 && <p>You have not created any posts yet.</p>}

      {posts.map((post) => (
        <article className="dashboard-item" key={post._id}>
          <div>
            <h2>{post.title}</h2>
            <p className="muted">
              {post.status} · {post.category}
            </p>
          </div>

          <div>
            <Link to={`/edit/${post._id}`}>Edit</Link>
            <button onClick={() => deletePost(post._id)}>
              Delete
            </button>
          </div>
        </article>
      ))}
    </main>
  );
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Navbar />

        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/posts/:id" element={<PostDetails />} />
          <Route path="/login" element={<AuthPage mode="login" />} />
          <Route path="/signup" element={<AuthPage mode="signup" />} />

          <Route
            path="/create"
            element={
              <ProtectedRoute>
                <PostForm />
              </ProtectedRoute>
            }
          />

          <Route
            path="/edit/:id"
            element={
              <ProtectedRoute>
                <PostForm editing />
              </ProtectedRoute>
            }
          />

          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;