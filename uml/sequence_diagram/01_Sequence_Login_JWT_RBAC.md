# Sequence Diagram 01 — Login, Autentikasi JWT & Otorisasi RBAC

```mermaid
%%{init: {'theme': 'neutral', 'themeVariables': {'fontFamily': 'Arial', 'primaryColor': '#FFFFFF', 'primaryTextColor': '#000000', 'primaryBorderColor': '#000000', 'lineColor': '#000000', 'secondaryColor': '#F2F2F2', 'tertiaryColor': '#FFFFFF'}}}%%
sequenceDiagram
  autonumber
  participant Browser as Browser (Pengguna)
  participant Router as Express Router & Auth/RBAC
  participant Ctrl as AuthController
  participant Model as User Model (Sequelize)
  participant DB as PostgreSQL (jadwalin_db)

  Browser->>+Router: POST /api/auth/login (username, password)
  Router->>+Ctrl: login(req, res)
  Ctrl->>+Model: User.findOne(where username)
  Model->>+DB: SELECT * FROM users WHERE username = $1
  DB-->>-Model: record user / null
  Model-->>-Ctrl: user.validPassword(password) [bcrypt]

  alt Kredensial Valid
    Ctrl->>Ctrl: jwt.sign(payload, JWT_SECRET, 7d)
    Ctrl-->>Browser: Set-Cookie jwt (HttpOnly) + 200 OK (redirect role)
  else Kredensial Salah
    Ctrl-->>Browser: 401 Unauthorized (Kredensial tidak valid)
  end
  deactivate Ctrl
  deactivate Router

  Browser->>+Router: GET /role/dashboard (Cookie jwt)
  Router->>Router: verifyToken() & authorizeRole(role)
  Router-->>-Browser: 200 OK Render EJS Dashboard / 403 Forbidden
```
