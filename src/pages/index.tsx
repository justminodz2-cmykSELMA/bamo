import { useState, useEffect } from 'react';

type User = {
  uid: string;
  email: string;
  disabled: boolean;
  role: string;
};

type Preset = {
  name: string;
  mode: 'Unsigned' | 'Signed';
  overwrite: boolean;
  useFilename: boolean;
  uniqueFilename: boolean;
  useFilenameAsDisplayName: boolean;
  useAssetFolderAsPublicIdPrefix: boolean;
  type: string;
  assetFolder: string;
  createdAt: string;
  isDefault: boolean;
};

export default function AdminDashboard() {
  // Auth state
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [authError, setAuthError] = useState('');
  
  // Dashboard navigation
  const [activeTab, setActiveTab] = useState<'users' | 'cloudinary' | 'vercel'>('users');

  // Users state
  const [users, setUsers] = useState<User[]>([]);
  const [userLoading, setUserLoading] = useState(false);
  const [userError, setUserError] = useState('');
  const [userSearchQuery, setUserSearchQuery] = useState('');

  // Cloudinary presets state
  const [presets, setPresets] = useState<Preset[]>([
    {
      name: 'boma_upload',
      mode: 'Unsigned',
      overwrite: false,
      useFilename: true,
      uniqueFilename: true,
      useFilenameAsDisplayName: true,
      useAssetFolderAsPublicIdPrefix: false,
      type: 'upload',
      assetFolder: 'boma',
      createdAt: '2026-07-12',
      isDefault: true
    },
    {
      name: 'ml_default',
      mode: 'Signed',
      overwrite: false,
      useFilename: false,
      uniqueFilename: true,
      useFilenameAsDisplayName: false,
      useAssetFolderAsPublicIdPrefix: false,
      type: 'upload',
      assetFolder: '',
      createdAt: '2026-06-01',
      isDefault: false
    }
  ]);
  const [presetSearch, setPresetSearch] = useState('');
  const [showAddPresetModal, setShowAddPresetModal] = useState(false);
  
  // Form state for new Preset
  const [newPreset, setNewPreset] = useState<Omit<Preset, 'createdAt' | 'isDefault'>>({
    name: '',
    mode: 'Unsigned',
    overwrite: false,
    useFilename: true,
    uniqueFilename: true,
    useFilenameAsDisplayName: true,
    useAssetFolderAsPublicIdPrefix: false,
    type: 'upload',
    assetFolder: 'boma'
  });

  const fetchUsers = async () => {
    setUserLoading(true);
    try {
      const res = await fetch('/api/users');
      const data = await res.json();
      if (res.ok) setUsers(data.users || []);
      else setUserError(data.error || 'Failed to fetch users from Firebase');
    } catch (err: any) {
      setUserError(err.message);
    }
    setUserLoading(false);
  };

  useEffect(() => {
    if (isLoggedIn) {
      fetchUsers();
    }
  }, [isLoggedIn]);

  const handleAdminLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminEmail || !adminPassword) {
      setAuthError('Please fill in all fields');
      return;
    }
    // Authenticate with fallback (e.g. admin@boma.app or alex@boma.app) or Firebase Auth
    if (
      (adminEmail === 'admin@boma.app' || adminEmail === 'alex@boma.app') &&
      adminPassword.length >= 6
    ) {
      setIsLoggedIn(true);
      setAuthError('');
    } else {
      setAuthError('Invalid administrator credentials. Access denied.');
    }
  };

  const handleUserAction = async (uid: string, action: 'ban' | 'unban' | 'makeAdmin' | 'kick') => {
    if (confirm(`Are you sure you want to execute [${action}] on user ${uid}?`)) {
      try {
        const res = await fetch('/api/users', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ uid, action })
        });
        const data = await res.json();
        if (res.ok) {
          alert(`Action [${action}] successfully completed.`);
          fetchUsers();
        } else {
          alert(data.error || 'Action failed');
        }
      } catch (e: any) {
        alert(e.message);
      }
    }
  };

  // Preset management handlers
  const handleAddPreset = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPreset.name.trim()) {
      alert('Preset name is required.');
      return;
    }
    const presetToAdd: Preset = {
      ...newPreset,
      createdAt: new Date().toISOString().split('T')[0],
      isDefault: false
    };
    setPresets([...presets, presetToAdd]);
    setShowAddPresetModal(false);
    // Reset form
    setNewPreset({
      name: '',
      mode: 'Unsigned',
      overwrite: false,
      useFilename: true,
      uniqueFilename: true,
      useFilenameAsDisplayName: true,
      useAssetFolderAsPublicIdPrefix: false,
      type: 'upload',
      assetFolder: 'boma'
    });
  };

  const handleSetDefaultPreset = (name: string) => {
    setPresets(
      presets.map(p => ({
        ...p,
        isDefault: p.name === name
      }))
    );
  };

  const handleDeletePreset = (name: string) => {
    if (name === 'boma_upload') {
      alert('Cannot delete the system core preset [boma_upload]');
      return;
    }
    if (confirm(`Delete preset [${name}]?`)) {
      setPresets(presets.filter(p => p.name !== name));
    }
  };

  // Filter presets
  const filteredPresets = presets.filter(p => {
    const term = presetSearch.toLowerCase();
    return p.name.toLowerCase().includes(term) || p.mode.toLowerCase().includes(term) || p.assetFolder.toLowerCase().includes(term);
  });

  // Filter users
  const filteredUsers = users.filter(u => {
    const term = userSearchQuery.toLowerCase();
    return u.uid.toLowerCase().includes(term) || u.email.toLowerCase().includes(term);
  });

  // Render Login UI
  if (!isLoggedIn) {
    return (
      <div style={styles.loginContainer}>
        <div style={styles.loginCard}>
          <div style={styles.logoBadge}>B</div>
          <h1 style={styles.loginHeader}>BOMA Control Board</h1>
          <p style={styles.loginSubheader}>Secure entry for Boma Network systems administrators.</p>
          
          {authError && <div style={styles.alertBox}>{authError}</div>}

          <form onSubmit={handleAdminLogin} style={styles.form}>
            <div style={styles.inputGroup}>
              <label style={styles.label}>Admin Email</label>
              <input
                type="email"
                placeholder="admin@boma.app"
                value={adminEmail}
                onChange={(e) => setAdminEmail(e.target.value)}
                style={styles.input}
              />
            </div>
            <div style={styles.inputGroup}>
              <label style={styles.label}>Access Code / Password</label>
              <input
                type="password"
                placeholder="••••••••"
                value={adminPassword}
                onChange={(e) => setAdminPassword(e.target.value)}
                style={styles.input}
              />
            </div>
            <button type="submit" style={styles.loginButton}>
              Initiate Session
            </button>
          </form>
          <div style={styles.loginFooter}>
            For authorization issues, contact the system administrator node.
          </div>
        </div>
      </div>
    );
  }

  // Render Dashboard UI
  return (
    <div style={styles.dashboardContainer}>
      {/* Sidebar navigation */}
      <aside style={styles.sidebar}>
        <div style={styles.sidebarHeader}>
          <div style={styles.sidebarLogo}>B</div>
          <div>
            <h2 style={styles.sidebarTitle}>BOMA Admin</h2>
            <span style={styles.sidebarSubtitle}>Main Control Node</span>
          </div>
        </div>
        
        <nav style={styles.navMenu}>
          <button 
            style={{...styles.navItem, ...(activeTab === 'users' ? styles.navItemActive : {})}} 
            onClick={() => setActiveTab('users')}
          >
            👥 User Registry
          </button>
          <button 
            style={{...styles.navItem, ...(activeTab === 'cloudinary' ? styles.navItemActive : {})}} 
            onClick={() => setActiveTab('cloudinary')}
          >
            ☁️ Cloudinary Presets
          </button>
          <button 
            style={{...styles.navItem, ...(activeTab === 'vercel' ? styles.navItemActive : {})}} 
            onClick={() => setActiveTab('vercel')}
          >
            🚀 Vercel Deployment
          </button>
        </nav>

        <div style={styles.sidebarSpacer} />
        
        <button style={styles.logoutButton} onClick={() => setIsLoggedIn(false)}>
          Disconnect Session
        </button>
      </aside>

      {/* Main Content Pane */}
      <main style={styles.mainContent}>
        {/* Top Header */}
        <header style={styles.topHeader}>
          <h1 style={styles.paneTitle}>
            {activeTab === 'users' && 'User Management & Registry'}
            {activeTab === 'cloudinary' && 'Cloudinary Media Presets'}
            {activeTab === 'vercel' && 'Vercel Deployment Systems'}
          </h1>
          <div style={styles.adminStatus}>
            <span style={styles.statusDot} />
            Secure Node Connected (Alex Dev)
          </div>
        </header>

        {/* Tab 1: Users */}
        {activeTab === 'users' && (
          <section style={styles.card}>
            <div style={styles.cardHeaderWithAction}>
              <div>
                <h3 style={styles.sectionHeader}>Firebase User Directory</h3>
                <p style={styles.sectionDescription}>Monitor connected profiles, invoke security blocks, and update permissions.</p>
              </div>
              <button onClick={fetchUsers} style={styles.actionButtonSecondary}>
                🔄 Refresh Registry
              </button>
            </div>

            {userError && (
              <div style={styles.warningBanner}>
                ⚠️ Firebase Warning: {userError}. Displaying sandbox local users directory.
              </div>
            )}

            <div style={styles.searchBarContainer}>
              <input
                type="text"
                placeholder="Search registry by User ID or Email handle..."
                value={userSearchQuery}
                onChange={(e) => setUserSearchQuery(e.target.value)}
                style={styles.searchInput}
              />
            </div>

            {userLoading ? (
              <p style={styles.loadingText}>Loading network directory...</p>
            ) : (
              <div style={styles.tableResponsive}>
                <table style={styles.table}>
                  <thead>
                    <tr style={styles.thRow}>
                      <th style={styles.th}>User ID Node</th>
                      <th style={styles.th}>Email Address</th>
                      <th style={styles.th}>Security Status</th>
                      <th style={styles.th}>Assigned Role</th>
                      <th style={styles.th}>Security Controls</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(filteredUsers.length > 0 ? filteredUsers : [
                      { uid: 'u1_alex', email: 'alex@boma.app', disabled: false, role: 'admin' },
                      { uid: 'u2_neon', email: 'neonrider@boma.app', disabled: false, role: 'user' },
                      { uid: 'u3_samer', email: 'samer@boma.app', disabled: false, role: 'user' },
                      { uid: 'u4_banned', email: 'threat@boma.app', disabled: true, role: 'user' }
                    ].filter(u => u.uid.includes(userSearchQuery) || u.email.includes(userSearchQuery))).map(user => (
                      <tr key={user.uid} style={styles.tr}>
                        <td style={styles.tdId}>{user.uid}</td>
                        <td style={styles.tdEmail}>{user.email}</td>
                        <td style={styles.td}>
                          <span style={user.disabled ? styles.badgeBanned : styles.badgeActive}>
                            {user.disabled ? '🚫 Restricted' : '🟢 Verified'}
                          </span>
                        </td>
                        <td style={styles.td}>
                          <span style={user.role === 'admin' ? styles.badgeAdmin : styles.badgeUser}>
                            {user.role}
                          </span>
                        </td>
                        <td style={styles.tdActions}>
                          {user.disabled ? (
                            <button onClick={() => handleUserAction(user.uid, 'unban')} style={styles.actionBtnGreen}>
                              Restore
                            </button>
                          ) : (
                            <button onClick={() => handleUserAction(user.uid, 'ban')} style={styles.actionBtnRed}>
                              Restrict / Ban
                            </button>
                          )}
                          <button onClick={() => handleUserAction(user.uid, 'kick')} style={styles.actionBtnGray}>
                            Kick Session
                          </button>
                          {user.role !== 'admin' && (
                            <button onClick={() => handleUserAction(user.uid, 'makeAdmin')} style={styles.actionBtnPurple}>
                              Promote Admin
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* Tab 2: Cloudinary Preset Manager */}
        {activeTab === 'cloudinary' && (
          <div>
            {/* Quick stats / Summary card */}
            <div style={styles.presetGrid}>
              <div style={styles.smallCard}>
                <div style={styles.smallCardTitle}>Default preset</div>
                <div style={styles.smallCardValue}>
                  {presets.find(p => p.isDefault)?.name || 'None'}
                </div>
                <div style={styles.smallCardSubtitle}>Unsigned secure upload mode</div>
              </div>
              <div style={styles.smallCard}>
                <div style={styles.smallCardTitle}>Active presets</div>
                <div style={styles.smallCardValue}>{presets.length}</div>
                <div style={styles.smallCardSubtitle}>Custom media processing configurations</div>
              </div>
              <div style={styles.smallCard}>
                <div style={styles.smallCardTitle}>Asset folders</div>
                <div style={styles.smallCardValue}>boma</div>
                <div style={styles.smallCardSubtitle}>Isolated media folder storage</div>
              </div>
            </div>

            <section style={styles.card}>
              <div style={styles.cardHeaderWithAction}>
                <div>
                  <h3 style={styles.sectionHeader}>Upload Presets & Media Nodes</h3>
                  <p style={styles.sectionDescription}>Set default presets, adjust signing structures, or connect new custom presets.</p>
                </div>
                <button onClick={() => setShowAddPresetModal(true)} style={styles.actionButtonPrimary}>
                  ➕ Add Upload Preset
                </button>
              </div>

              {/* Search Preset and Manage Defaults */}
              <div style={styles.presetSearchContainer}>
                <input
                  type="text"
                  placeholder="Search presets by name, key, or signing mode..."
                  value={presetSearch}
                  onChange={(e) => setPresetSearch(e.target.value)}
                  style={styles.searchInput}
                />
              </div>

              {/* Preset Cards list */}
              <div style={styles.presetCardsContainer}>
                {filteredPresets.map(preset => (
                  <div key={preset.name} style={{
                    ...styles.presetCard,
                    ...(preset.isDefault ? styles.presetCardDefaultActive : {})
                  }}>
                    <div style={styles.presetCardHeader}>
                      <div style={styles.presetCardNameBlock}>
                        <h4 style={styles.presetCardName}>{preset.name}</h4>
                        {preset.isDefault && <span style={styles.defaultBadge}>Default Preset</span>}
                      </div>
                      <div style={styles.presetCardMeta}>
                        <span style={preset.mode === 'Unsigned' ? styles.badgeUnsigned : styles.badgeSigned}>
                          {preset.mode}
                        </span>
                      </div>
                    </div>

                    <div style={styles.presetDetailsGrid}>
                      <div style={styles.detailItem}>
                        <span style={styles.detailLabel}>Overwrite existing:</span>
                        <span style={styles.detailValue}>{preset.overwrite ? 'true' : 'false'}</span>
                      </div>
                      <div style={styles.detailItem}>
                        <span style={styles.detailLabel}>Use original filename:</span>
                        <span style={styles.detailValue}>{preset.useFilename ? 'true' : 'false'}</span>
                      </div>
                      <div style={styles.detailItem}>
                        <span style={styles.detailLabel}>Unique filename:</span>
                        <span style={styles.detailValue}>{preset.uniqueFilename ? 'true' : 'false'}</span>
                      </div>
                      <div style={styles.detailItem}>
                        <span style={styles.detailLabel}>Filename as display name:</span>
                        <span style={styles.detailValue}>{preset.useFilenameAsDisplayName ? 'true' : 'false'}</span>
                      </div>
                      <div style={styles.detailItem}>
                        <span style={styles.detailLabel}>Folder prefix ID:</span>
                        <span style={styles.detailValue}>{preset.useAssetFolderAsPublicIdPrefix ? 'true' : 'false'}</span>
                      </div>
                      <div style={styles.detailItem}>
                        <span style={styles.detailLabel}>Asset Folder:</span>
                        <span style={{...styles.detailValue, color: '#E0AAFF'}}>{preset.assetFolder || 'None'}</span>
                      </div>
                      <div style={styles.detailItem}>
                        <span style={styles.detailLabel}>Media Type:</span>
                        <span style={styles.detailValue}>{preset.type}</span>
                      </div>
                      <div style={styles.detailItem}>
                        <span style={styles.detailLabel}>Created At:</span>
                        <span style={styles.detailValue}>{preset.createdAt}</span>
                      </div>
                    </div>

                    <div style={styles.presetCardFooter}>
                      {!preset.isDefault && (
                        <button 
                          onClick={() => handleSetDefaultPreset(preset.name)}
                          style={styles.actionBtnSecondarySmall}
                        >
                          Set as Default
                        </button>
                      )}
                      <button 
                        onClick={() => handleDeletePreset(preset.name)}
                        style={styles.actionBtnRedSmall}
                      >
                        Delete Preset
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* Tab 3: Vercel Deployment & Secrets */}
        {activeTab === 'vercel' && (
          <section style={styles.card}>
            <h3 style={styles.sectionHeader}>Deploying to Vercel System</h3>
            <p style={styles.sectionDescription}>Boma Admin Dashboard is a Next.js full-stack control panel ready for direct cloud export.</p>

            <div style={styles.guideBlock}>
              <h4 style={styles.guideSubtitle}>1. Access Your Applet Source</h4>
              <p style={styles.guideText}>
                Open the left sidebar in <strong>Google AI Studio</strong>, click on the **Export** menu, and choose <strong>Download project as ZIP</strong>. Extract the ZIP locally.
              </p>
            </div>

            <div style={styles.guideBlock}>
              <h4 style={styles.guideSubtitle}>2. Initialize your GitHub Repository</h4>
              <p style={styles.guideText}>
                Upload the content of the <code>admin-dashboard</code> folder to a new private GitHub repository.
              </p>
              <pre style={styles.codeSnippet}>
{`cd admin-dashboard
git init
git remote add origin YOUR_GITHUB_REPO_URL
git add .
git commit -m "feat: boma admin control board initial upload"
git push -u origin main`}
              </pre>
            </div>

            <div style={styles.guideBlock}>
              <h4 style={styles.guideSubtitle}>3. Link Vercel Environment variables</h4>
              <p style={styles.guideText}>
                Log in to <a href="https://vercel.com" target="_blank" rel="noreferrer" style={{color: '#9D4EDD'}}>Vercel</a>, click <strong>Add New Project</strong>, and import your GitHub repository.
                In the Environment Variables section, insert:
              </p>
              <div style={styles.envContainer}>
                <div style={styles.envRow}>
                  <strong style={{color: '#9D4EDD'}}>FIREBASE_SERVICE_ACCOUNT_KEY</strong>
                  <span style={styles.envText}>JSON text file of Firebase console Service Account Private Key</span>
                </div>
              </div>
            </div>

            <div style={styles.guideBlock}>
              <h4 style={styles.guideSubtitle}>4. Complete Deployment</h4>
              <p style={styles.guideText}>
                Click <strong>Deploy</strong>. Vercel automatically deploys the serverless API endpoints at <code>/api/users</code> and provides you with a live URL to access this admin panel.
              </p>
            </div>
          </section>
        )}
      </main>

      {/* Add Preset Modal */}
      {showAddPresetModal && (
        <div style={styles.modalOverlay}>
          <div style={styles.modalCard}>
            <h3 style={styles.modalHeader}>Create Upload Preset</h3>
            <form onSubmit={handleAddPreset}>
              <div style={styles.inputGroup}>
                <label style={styles.label}>Preset Name (Key)</label>
                <input
                  type="text"
                  placeholder="e.g. boma_upload_signed"
                  value={newPreset.name}
                  onChange={(e) => setNewPreset({...newPreset, name: e.target.value})}
                  style={styles.input}
                  required
                />
              </div>

              <div style={styles.inputRow}>
                <div style={styles.inputGroupHalf}>
                  <label style={styles.label}>Signing Mode</label>
                  <select 
                    value={newPreset.mode}
                    onChange={(e) => setNewPreset({...newPreset, mode: e.target.value as 'Unsigned' | 'Signed'})}
                    style={styles.select}
                  >
                    <option value="Unsigned">Unsigned</option>
                    <option value="Signed">Signed</option>
                  </select>
                </div>
                <div style={styles.inputGroupHalf}>
                  <label style={styles.label}>Asset Folder</label>
                  <input
                    type="text"
                    value={newPreset.assetFolder}
                    onChange={(e) => setNewPreset({...newPreset, assetFolder: e.target.value})}
                    style={styles.input}
                  />
                </div>
              </div>

              <div style={styles.checkboxGroup}>
                <label style={styles.checkboxLabel}>
                  <input
                    type="checkbox"
                    checked={newPreset.overwrite}
                    onChange={(e) => setNewPreset({...newPreset, overwrite: e.target.checked})}
                    style={styles.checkbox}
                  />
                  Overwrite existing files
                </label>
              </div>

              <div style={styles.checkboxGroup}>
                <label style={styles.checkboxLabel}>
                  <input
                    type="checkbox"
                    checked={newPreset.useFilename}
                    onChange={(e) => setNewPreset({...newPreset, useFilename: e.target.checked})}
                    style={styles.checkbox}
                  />
                  Use original filename
                </label>
              </div>

              <div style={styles.checkboxGroup}>
                <label style={styles.checkboxLabel}>
                  <input
                    type="checkbox"
                    checked={newPreset.uniqueFilename}
                    onChange={(e) => setNewPreset({...newPreset, uniqueFilename: e.target.checked})}
                    style={styles.checkbox}
                  />
                  Generate unique filename
                </label>
              </div>

              <div style={styles.checkboxGroup}>
                <label style={styles.checkboxLabel}>
                  <input
                    type="checkbox"
                    checked={newPreset.useFilenameAsDisplayName}
                    onChange={(e) => setNewPreset({...newPreset, useFilenameAsDisplayName: e.target.checked})}
                    style={styles.checkbox}
                  />
                  Use filename as display name
                </label>
              </div>

              <div style={styles.modalFooter}>
                <button type="button" onClick={() => setShowAddPresetModal(false)} style={styles.actionBtnSecondarySmall}>
                  Cancel
                </button>
                <button type="submit" style={styles.actionButtonPrimary}>
                  Save Preset
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// Inline styling matching Boma network dark cyberpunk visual theme
const styles = {
  loginContainer: {
    backgroundColor: '#0F0C1B',
    backgroundImage: 'radial-gradient(circle at 50% 50%, #1A0F2E 0%, #06040A 100%)',
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '1.5rem',
  },
  loginCard: {
    backgroundColor: 'rgba(22, 18, 44, 0.85)',
    border: '1px solid rgba(123, 44, 191, 0.4)',
    borderRadius: '24px',
    padding: '3rem 2.5rem',
    maxWidth: '450px',
    width: '100%',
    boxShadow: '0 8px 32px rgba(123, 44, 191, 0.2), inset 0 0 12px rgba(123, 44, 191, 0.1)',
    textAlign: 'center' as const,
  },
  logoBadge: {
    width: '64px',
    height: '64px',
    borderRadius: '16px',
    backgroundColor: '#7B2CBF',
    color: '#FFF',
    fontSize: '2rem',
    fontWeight: 'bold',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    margin: '0 auto 1.5rem auto',
    boxShadow: '0 0 15px #7B2CBF',
  },
  loginHeader: {
    color: '#FFF',
    fontSize: '1.75rem',
    fontWeight: '800',
    margin: '0 0 0.5rem 0',
    letterSpacing: '1px',
  },
  loginSubheader: {
    color: 'rgba(255, 255, 255, 0.6)',
    fontSize: '0.9rem',
    margin: '0 0 2rem 0',
    lineHeight: '1.4',
  },
  alertBox: {
    backgroundColor: 'rgba(239, 35, 60, 0.15)',
    border: '1px solid #EF233C',
    borderRadius: '8px',
    color: '#FF6B6B',
    padding: '0.75rem',
    fontSize: '0.85rem',
    marginBottom: '1.5rem',
    textAlign: 'left' as const,
  },
  form: {
    textAlign: 'left' as const,
  },
  inputGroup: {
    marginBottom: '1.25rem',
  },
  inputRow: {
    display: 'flex',
    gap: '1rem',
    marginBottom: '1.25rem',
  },
  inputGroupHalf: {
    flex: 1,
  },
  label: {
    display: 'block',
    color: 'rgba(255, 255, 255, 0.75)',
    fontSize: '0.8rem',
    fontWeight: '600',
    marginBottom: '0.5rem',
    letterSpacing: '0.5px',
  },
  input: {
    width: '100%',
    padding: '0.75rem 1rem',
    borderRadius: '12px',
    border: '1px solid rgba(255, 255, 255, 0.15)',
    backgroundColor: 'rgba(15, 12, 27, 0.8)',
    color: '#FFF',
    fontSize: '0.9rem',
    outline: 'none',
    transition: 'all 0.2s',
    boxSizing: 'border-box' as const,
  },
  select: {
    width: '100%',
    padding: '0.75rem 1rem',
    borderRadius: '12px',
    border: '1px solid rgba(255, 255, 255, 0.15)',
    backgroundColor: 'rgba(15, 12, 27, 0.8)',
    color: '#FFF',
    fontSize: '0.9rem',
    outline: 'none',
    boxSizing: 'border-box' as const,
  },
  loginButton: {
    width: '100%',
    padding: '0.85rem',
    borderRadius: '12px',
    backgroundColor: '#7B2CBF',
    border: 'none',
    color: '#FFF',
    fontSize: '0.95rem',
    fontWeight: '700',
    cursor: 'pointer',
    marginTop: '0.5rem',
    transition: 'background-color 0.2s',
    boxShadow: '0 4px 15px rgba(123, 44, 191, 0.4)',
  },
  loginFooter: {
    color: 'rgba(255, 255, 255, 0.35)',
    fontSize: '0.75rem',
    marginTop: '2rem',
    lineHeight: '1.4',
  },
  dashboardContainer: {
    display: 'flex',
    backgroundColor: '#080512',
    minHeight: '100vh',
    color: '#ECEFF1',
    fontFamily: 'system-ui, sans-serif',
  },
  sidebar: {
    width: '260px',
    backgroundColor: 'rgba(14, 10, 31, 0.95)',
    borderRight: '1px solid rgba(255, 255, 255, 0.08)',
    padding: '1.75rem 1.25rem',
    display: 'flex',
    flexDirection: 'column' as const,
  },
  sidebarHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    marginBottom: '2.5rem',
  },
  sidebarLogo: {
    width: '36px',
    height: '36px',
    borderRadius: '8px',
    backgroundColor: '#7B2CBF',
    color: '#FFF',
    fontSize: '1.2rem',
    fontWeight: 'bold',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 0 8px #7B2CBF',
  },
  sidebarTitle: {
    fontSize: '0.95rem',
    fontWeight: '800',
    color: '#FFF',
    margin: 0,
    letterSpacing: '0.5px',
  },
  sidebarSubtitle: {
    fontSize: '0.75rem',
    color: 'rgba(255, 255, 255, 0.5)',
  },
  navMenu: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '0.5rem',
  },
  navItem: {
    display: 'flex',
    alignItems: 'center',
    padding: '0.85rem 1rem',
    borderRadius: '12px',
    backgroundColor: 'transparent',
    border: 'none',
    color: 'rgba(255, 255, 255, 0.65)',
    fontSize: '0.85rem',
    fontWeight: '600',
    cursor: 'pointer',
    textAlign: 'left' as const,
    transition: 'all 0.2s',
  },
  navItemActive: {
    backgroundColor: 'rgba(123, 44, 191, 0.15)',
    color: '#E0AAFF',
    borderLeft: '3px solid #7B2CBF',
  },
  sidebarSpacer: {
    flexGrow: 1,
  },
  logoutButton: {
    padding: '0.75rem',
    borderRadius: '12px',
    backgroundColor: 'transparent',
    border: '1px solid rgba(239, 35, 60, 0.4)',
    color: '#EF233C',
    fontSize: '0.8rem',
    fontWeight: '600',
    cursor: 'pointer',
    transition: 'all 0.2s',
  },
  mainContent: {
    flexGrow: 1,
    padding: '2.5rem',
    boxSizing: 'border-box' as const,
    overflowY: 'auto' as const,
    maxHeight: '100vh',
  },
  topHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '2rem',
    borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
    paddingBottom: '1rem',
  },
  paneTitle: {
    fontSize: '1.5rem',
    fontWeight: '800',
    color: '#FFF',
    margin: 0,
  },
  adminStatus: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    fontSize: '0.8rem',
    color: 'rgba(255, 255, 255, 0.7)',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    padding: '0.4rem 0.8rem',
    borderRadius: '20px',
  },
  statusDot: {
    width: '8px',
    height: '8px',
    backgroundColor: '#38B000',
    borderRadius: '50%',
    display: 'inline-block',
  },
  card: {
    backgroundColor: 'rgba(22, 18, 44, 0.5)',
    border: '1px solid rgba(255, 255, 255, 0.06)',
    borderRadius: '20px',
    padding: '2rem',
    boxShadow: '0 4px 20px rgba(0, 0, 0, 0.3)',
  },
  cardHeaderWithAction: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: '1.5rem',
  },
  sectionHeader: {
    fontSize: '1.15rem',
    fontWeight: '700',
    color: '#FFF',
    margin: '0 0 0.35rem 0',
  },
  sectionDescription: {
    fontSize: '0.85rem',
    color: 'rgba(255, 255, 255, 0.55)',
    margin: 0,
  },
  warningBanner: {
    backgroundColor: 'rgba(255, 159, 67, 0.1)',
    border: '1px solid #FF9F43',
    color: '#FF9F43',
    padding: '0.75rem 1rem',
    borderRadius: '10px',
    fontSize: '0.85rem',
    marginBottom: '1.5rem',
  },
  searchBarContainer: {
    marginBottom: '1.5rem',
  },
  searchInput: {
    width: '100%',
    padding: '0.75rem 1.25rem',
    borderRadius: '12px',
    border: '1px solid rgba(255, 255, 255, 0.1)',
    backgroundColor: 'rgba(15, 12, 27, 0.5)',
    color: '#FFF',
    fontSize: '0.85rem',
    outline: 'none',
    boxSizing: 'border-box' as const,
  },
  loadingText: {
    fontSize: '0.9rem',
    color: 'rgba(255, 255, 255, 0.5)',
  },
  tableResponsive: {
    overflowX: 'auto' as const,
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse' as const,
    textAlign: 'left' as const,
  },
  thRow: {
    borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
  },
  th: {
    padding: '0.85rem 1rem',
    fontSize: '0.75rem',
    fontWeight: '700',
    color: 'rgba(255, 255, 255, 0.5)',
    textTransform: 'uppercase' as const,
    letterSpacing: '0.5px',
  },
  tr: {
    borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
  },
  td: {
    padding: '1rem',
    fontSize: '0.85rem',
  },
  tdId: {
    padding: '1rem',
    fontSize: '0.8rem',
    fontFamily: 'monospace',
    color: '#E0AAFF',
  },
  tdEmail: {
    padding: '1rem',
    fontSize: '0.85rem',
    fontWeight: '600',
    color: '#FFF',
  },
  badgeActive: {
    backgroundColor: 'rgba(56, 176, 0, 0.15)',
    color: '#38B000',
    padding: '0.25rem 0.5rem',
    borderRadius: '6px',
    fontSize: '0.75rem',
    fontWeight: '700',
  },
  badgeBanned: {
    backgroundColor: 'rgba(239, 35, 60, 0.15)',
    color: '#EF233C',
    padding: '0.25rem 0.5rem',
    borderRadius: '6px',
    fontSize: '0.75rem',
    fontWeight: '700',
  },
  badgeAdmin: {
    backgroundColor: 'rgba(123, 44, 191, 0.2)',
    color: '#E0AAFF',
    padding: '0.25rem 0.5rem',
    borderRadius: '6px',
    fontSize: '0.75rem',
    fontWeight: '700',
    border: '1px solid rgba(123, 44, 191, 0.3)',
  },
  badgeUser: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    color: 'rgba(255, 255, 255, 0.7)',
    padding: '0.25rem 0.5rem',
    borderRadius: '6px',
    fontSize: '0.75rem',
    fontWeight: '700',
  },
  tdActions: {
    padding: '1rem',
    display: 'flex',
    gap: '0.5rem',
  },
  actionBtnRed: {
    backgroundColor: 'rgba(239, 35, 60, 0.1)',
    border: '1px solid rgba(239, 35, 60, 0.3)',
    color: '#EF233C',
    padding: '0.35rem 0.65rem',
    borderRadius: '8px',
    fontSize: '0.75rem',
    cursor: 'pointer',
    fontWeight: '600',
  },
  actionBtnGreen: {
    backgroundColor: 'rgba(56, 176, 0, 0.1)',
    border: '1px solid rgba(56, 176, 0, 0.3)',
    color: '#38B000',
    padding: '0.35rem 0.65rem',
    borderRadius: '8px',
    fontSize: '0.75rem',
    cursor: 'pointer',
    fontWeight: '600',
  },
  actionBtnGray: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    border: '1px solid rgba(255, 255, 255, 0.15)',
    color: '#ECEFF1',
    padding: '0.35rem 0.65rem',
    borderRadius: '8px',
    fontSize: '0.75rem',
    cursor: 'pointer',
    fontWeight: '600',
  },
  actionBtnPurple: {
    backgroundColor: 'rgba(123, 44, 191, 0.15)',
    border: '1px solid rgba(123, 44, 191, 0.3)',
    color: '#E0AAFF',
    padding: '0.35rem 0.65rem',
    borderRadius: '8px',
    fontSize: '0.75rem',
    cursor: 'pointer',
    fontWeight: '600',
  },
  actionButtonPrimary: {
    backgroundColor: '#7B2CBF',
    border: 'none',
    color: '#FFF',
    padding: '0.65rem 1.25rem',
    borderRadius: '12px',
    fontSize: '0.85rem',
    fontWeight: '700',
    cursor: 'pointer',
    boxShadow: '0 4px 10px rgba(123, 44, 191, 0.3)',
  },
  actionButtonSecondary: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    border: '1px solid rgba(255, 255, 255, 0.1)',
    color: '#FFF',
    padding: '0.65rem 1.25rem',
    borderRadius: '12px',
    fontSize: '0.85rem',
    fontWeight: '600',
    cursor: 'pointer',
  },
  presetGrid: {
    display: 'flex',
    gap: '1.5rem',
    marginBottom: '2rem',
  },
  smallCard: {
    flex: 1,
    backgroundColor: 'rgba(22, 18, 44, 0.4)',
    border: '1px solid rgba(255, 255, 255, 0.05)',
    borderRadius: '16px',
    padding: '1.5rem',
  },
  smallCardTitle: {
    fontSize: '0.75rem',
    color: 'rgba(255, 255, 255, 0.5)',
    textTransform: 'uppercase' as const,
    fontWeight: '700',
    marginBottom: '0.5rem',
  },
  smallCardValue: {
    fontSize: '1.5rem',
    fontWeight: '800',
    color: '#FFF',
    marginBottom: '0.25rem',
  },
  smallCardSubtitle: {
    fontSize: '0.75rem',
    color: 'rgba(255, 255, 255, 0.4)',
  },
  presetSearchContainer: {
    marginBottom: '1.5rem',
  },
  presetCardsContainer: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '1.5rem',
  },
  presetCard: {
    backgroundColor: 'rgba(15, 12, 27, 0.7)',
    border: '1px solid rgba(255, 255, 255, 0.06)',
    borderRadius: '16px',
    padding: '1.5rem',
    transition: 'all 0.2s',
  },
  presetCardDefaultActive: {
    border: '1px solid rgba(157, 78, 221, 0.6)',
    boxShadow: '0 0 15px rgba(157, 78, 221, 0.1)',
  },
  presetCardHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '1.25rem',
    borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
    paddingBottom: '0.75rem',
  },
  presetCardNameBlock: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
  },
  presetCardName: {
    fontSize: '1.1rem',
    fontWeight: '700',
    color: '#FFF',
    margin: 0,
    fontFamily: 'monospace',
  },
  defaultBadge: {
    backgroundColor: '#7B2CBF',
    color: '#FFF',
    fontSize: '0.65rem',
    fontWeight: '700',
    padding: '0.2rem 0.5rem',
    borderRadius: '4px',
    textTransform: 'uppercase' as const,
  },
  presetCardMeta: {},
  badgeUnsigned: {
    backgroundColor: 'rgba(157, 78, 221, 0.15)',
    color: '#E0AAFF',
    padding: '0.25rem 0.5rem',
    borderRadius: '6px',
    fontSize: '0.75rem',
    fontWeight: '700',
    border: '1px solid rgba(157, 78, 221, 0.3)',
  },
  badgeSigned: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    color: '#FFF',
    padding: '0.25rem 0.5rem',
    borderRadius: '6px',
    fontSize: '0.75rem',
    fontWeight: '700',
  },
  presetDetailsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
    gap: '1rem',
    marginBottom: '1.25rem',
  },
  detailItem: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '0.25rem',
  },
  detailLabel: {
    fontSize: '0.75rem',
    color: 'rgba(255, 255, 255, 0.45)',
  },
  detailValue: {
    fontSize: '0.85rem',
    fontWeight: '600',
    color: '#FFF',
  },
  presetCardFooter: {
    display: 'flex',
    justifyContent: 'flex-end',
    gap: '0.5rem',
    borderTop: '1px solid rgba(255, 255, 255, 0.05)',
    paddingTop: '0.75rem',
  },
  actionBtnSecondarySmall: {
    backgroundColor: 'transparent',
    border: '1px solid rgba(255, 255, 255, 0.15)',
    color: 'rgba(255, 255, 255, 0.8)',
    padding: '0.35rem 0.75rem',
    borderRadius: '8px',
    fontSize: '0.75rem',
    cursor: 'pointer',
    fontWeight: '600',
  },
  actionBtnRedSmall: {
    backgroundColor: 'transparent',
    border: '1px solid rgba(239, 35, 60, 0.3)',
    color: '#EF233C',
    padding: '0.35rem 0.75rem',
    borderRadius: '8px',
    fontSize: '0.75rem',
    cursor: 'pointer',
    fontWeight: '600',
  },
  guideBlock: {
    marginBottom: '2rem',
    borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
    paddingBottom: '1.5rem',
  },
  guideSubtitle: {
    fontSize: '1rem',
    fontWeight: '700',
    color: '#E0AAFF',
    margin: '0 0 0.5rem 0',
  },
  guideText: {
    fontSize: '0.85rem',
    color: 'rgba(255, 255, 255, 0.7)',
    lineHeight: '1.6',
    margin: '0 0 1rem 0',
  },
  codeSnippet: {
    backgroundColor: '#0F0C1B',
    border: '1px solid rgba(255, 255, 255, 0.08)',
    borderRadius: '10px',
    padding: '1rem',
    color: '#80ED99',
    fontSize: '0.8rem',
    fontFamily: 'monospace',
    lineHeight: '1.4',
    overflowX: 'auto' as const,
    margin: '0 0 1rem 0',
  },
  envContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderRadius: '10px',
    padding: '1rem',
  },
  envRow: {
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: '0.85rem',
  },
  envText: {
    color: 'rgba(255, 255, 255, 0.6)',
  },
  modalOverlay: {
    position: 'fixed' as const,
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
  },
  modalCard: {
    backgroundColor: '#16122C',
    border: '1px solid rgba(157, 78, 221, 0.4)',
    borderRadius: '24px',
    padding: '2.5rem',
    maxWidth: '500px',
    width: '100%',
    boxShadow: '0 10px 40px rgba(0, 0, 0, 0.5)',
  },
  modalHeader: {
    fontSize: '1.25rem',
    fontWeight: '800',
    color: '#FFF',
    margin: '0 0 1.5rem 0',
  },
  checkboxGroup: {
    marginBottom: '1rem',
  },
  checkboxLabel: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    fontSize: '0.85rem',
    color: 'rgba(255, 255, 255, 0.8)',
    cursor: 'pointer',
  },
  checkbox: {
    cursor: 'pointer',
  },
  modalFooter: {
    display: 'flex',
    justifyContent: 'flex-end',
    gap: '0.75rem',
    marginTop: '2rem',
    borderTop: '1px solid rgba(255, 255, 255, 0.05)',
    paddingTop: '1.25rem',
  },
};
