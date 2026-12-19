export default function SetupScreen() {
  return (
    <div className="auth">
      <h1>Connect your database</h1>
      <div className="muted">This app needs your Supabase keys.</div>
      <div className="notice">
        1. Copy <b>.env.example</b> to a new file named <b>.env</b><br />
        2. Paste your Project URL and anon key from Supabase (Project Settings, then API)<br />
        3. Stop the app (Ctrl + C) and run <b>npm run dev</b> again
      </div>
    </div>
  )
}
