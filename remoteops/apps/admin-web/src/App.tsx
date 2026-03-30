import { useState } from "react";

function App() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const token = localStorage.getItem("token");
  const user = localStorage.getItem("user");

  const handleLogin = async () => {
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email,
        password,
      }),
    });

    const data = await res.json();
    console.log(data);

    if (res.ok && data.access_token) {
      localStorage.setItem("token", data.access_token);
      localStorage.setItem("user", JSON.stringify(data.user));
      window.location.reload();
    } else {
      alert(data.error || "Login échoué");
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.location.reload();
  };

  if (token && user) {
    const parsedUser = JSON.parse(user);

    return (
      <div style={{ padding: 40 }}>
        <h1>Dashboard RemoteOps</h1>
        <p>Email : {parsedUser.email}</p>
        <p>Nom : {parsedUser.name}</p>
        <p>Rôle : {parsedUser.role}</p>
        <button onClick={handleLogout}>Déconnexion</button>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", justifyContent: "center", marginTop: 100 }}>
      <div style={{ width: 300 }}>
        <h2>RemoteOps Console</h2>

        <input
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          style={{ width: "100%", marginBottom: 10 }}
        />

        <input
          type="password"
          placeholder="Mot de passe"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          style={{ width: "100%", marginBottom: 10 }}
        />

        <button style={{ width: "100%" }} onClick={handleLogin}>
          Se connecter
        </button>
      </div>
    </div>
  );
}

export default App;
