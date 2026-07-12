import { useState, useEffect } from 'react';

type User = {
  uid: string;
  email: string;
  disabled: boolean;
  role: string;
};

export default function AdminDashboard() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/users');
      const data = await res.json();
      if (res.ok) setUsers(data.users || []);
      else setError(data.error || 'Failed to fetch users');
    } catch (err: any) {
      setError(err.message);
    }
    setLoading(false);
  };

  useEffect(() => {
    // Uncomment this when Firebase is properly configured
    // fetchUsers();
    
    // Mock data for initial preview without Firebase config
    setUsers([
      { uid: 'u1', email: 'alex@boma.app', disabled: false, role: 'admin' },
      { uid: 'u2', email: 'user@example.com', disabled: false, role: 'user' },
    ]);
  }, []);

  const handleAction = async (uid: string, action: 'ban' | 'unban' | 'makeAdmin' | 'kick') => {
    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ uid, action })
      });
      const data = await res.json();
      if (res.ok) {
        alert(`Action ${action} successful for ${uid}`);
        fetchUsers();
      } else {
        alert(data.error || 'Action failed');
      }
    } catch (e: any) {
      alert(e.message);
    }
  };

  return (
    <div style={{ padding: '2rem', maxWidth: '800px', margin: '0 auto' }}>
      <header style={{ borderBottom: '1px solid #ccc', paddingBottom: '1rem', marginBottom: '2rem' }}>
        <h1>Boma Admin Dashboard</h1>
        <p>Manage users, ban accounts, and assign roles.</p>
      </header>

      {error && <div style={{ color: 'red', marginBottom: '1rem' }}>{error}</div>}

      <section>
        <h2>Users List</h2>
        {loading ? <p>Loading users...</p> : (
          <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: '1rem' }}>
            <thead>
              <tr style={{ background: '#f5f5f5', textAlign: 'left' }}>
                <th style={{ padding: '10px', borderBottom: '1px solid #ddd' }}>User ID</th>
                <th style={{ padding: '10px', borderBottom: '1px solid #ddd' }}>Email</th>
                <th style={{ padding: '10px', borderBottom: '1px solid #ddd' }}>Status</th>
                <th style={{ padding: '10px', borderBottom: '1px solid #ddd' }}>Role</th>
                <th style={{ padding: '10px', borderBottom: '1px solid #ddd' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map(user => (
                <tr key={user.uid}>
                  <td style={{ padding: '10px', borderBottom: '1px solid #ddd' }}>{user.uid}</td>
                  <td style={{ padding: '10px', borderBottom: '1px solid #ddd' }}>{user.email}</td>
                  <td style={{ padding: '10px', borderBottom: '1px solid #ddd', color: user.disabled ? 'red' : 'green' }}>
                    {user.disabled ? 'Banned' : 'Active'}
                  </td>
                  <td style={{ padding: '10px', borderBottom: '1px solid #ddd' }}>
                    <span style={{ 
                      background: user.role === 'admin' ? '#000' : '#ddd',
                      color: user.role === 'admin' ? '#fff' : '#000',
                      padding: '4px 8px', borderRadius: '4px', fontSize: '12px'
                    }}>
                      {user.role || 'user'}
                    </span>
                  </td>
                  <td style={{ padding: '10px', borderBottom: '1px solid #ddd', gap: '8px', display: 'flex' }}>
                    {user.disabled ? (
                      <button onClick={() => handleAction(user.uid, 'unban')}>Unban</button>
                    ) : (
                      <button onClick={() => handleAction(user.uid, 'ban')}>Ban</button>
                    )}
                    <button onClick={() => handleAction(user.uid, 'kick')}>Kick</button>
                    {user.role !== 'admin' && (
                      <button onClick={() => handleAction(user.uid, 'makeAdmin')}>Make Admin</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section style={{ marginTop: '3rem', padding: '1.5rem', background: '#fefefe', border: '1px solid #eee', borderRadius: '8px' }}>
        <h3>Deployment Instructions to Vercel</h3>
        <ol style={{ lineHeight: '1.6' }}>
          <li>Download this repository as a ZIP file.</li>
          <li>Extract it and upload the <code>admin-dashboard</code> folder to a new GitHub repository.</li>
          <li>Go to <a href="https://vercel.com" target="_blank" rel="noreferrer">Vercel</a>, and import that repository.</li>
          <li>In Vercel Environment Variables, add <code>FIREBASE_SERVICE_ACCOUNT_KEY</code> (a stringified JSON from Firebase Console &gt; Project Settings &gt; Service Accounts).</li>
          <li>Deploy! The API routes in <code>src/pages/api</code> will act as your serverless backend.</li>
        </ol>
      </section>
    </div>
  );
}
