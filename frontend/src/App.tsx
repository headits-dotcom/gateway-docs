import { FormEvent, useEffect, useMemo, useState } from 'react';

type Role = 'SUPER_ADMIN' | 'DEPARTMENT_ADMIN' | 'FACULTY' | 'STUDENT';
type Status = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';

type User = {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: Role;
  departmentId?: string | null;
  department?: { name: string; code: string };
  isActive?: boolean;
};

type DocumentItem = {
  id: string;
  title: string;
  description?: string | null;
  status: Status;
  category?: { name: string } | null;
  department?: { name: string } | null;
  currentVersion?: { fileName: string; fileUrl: string; fileSizeBytes: number } | null;
  publicSlug?: string;
  qrCodeUrl?: string | null;
  viewCount?: number;
  downloadCount?: number;
  createdAt?: string;
};

type Department = {
  id: string;
  name: string;
  code: string;
  description?: string | null;
  _count?: { documents: number; users: number };
};

type Category = {
  id: string;
  name: string;
  description?: string | null;
  parentId?: string | null;
  _count?: { documents: number };
};

type Notice = { type: 'success' | 'error' | 'info'; text: string };

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000/api/v1';
const roles: Role[] = ['SUPER_ADMIN', 'DEPARTMENT_ADMIN', 'FACULTY', 'STUDENT'];
const statuses: Status[] = ['DRAFT', 'PUBLISHED', 'ARCHIVED'];

function formatDate(value?: string) {
  if (!value) return 'Not available';
  return new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
}

function isEditor(user?: User | null) {
  return Boolean(user && ['SUPER_ADMIN', 'DEPARTMENT_ADMIN', 'FACULTY'].includes(user.role));
}

function isAdmin(user?: User | null) {
  return Boolean(user && ['SUPER_ADMIN', 'DEPARTMENT_ADMIN'].includes(user.role));
}

function App() {
  const [accessToken, setAccessToken] = useState(() => localStorage.getItem('gateway_access_token') || '');
  const [refreshToken, setRefreshToken] = useState(() => localStorage.getItem('gateway_refresh_token') || '');
  const [user, setUser] = useState<User | null>(null);
  const [activeView, setActiveView] = useState('dashboard');
  const [notice, setNotice] = useState<Notice | null>(null);
  const [loading, setLoading] = useState(false);

  const authHeaders = useMemo(
    () => (accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
    [accessToken]
  );

  async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
    const headers = new Headers(options.headers);
    if (!(options.body instanceof FormData)) headers.set('Content-Type', 'application/json');
    Object.entries(authHeaders).forEach(([key, value]) => headers.set(key, value));

    const response = await fetch(`${API_BASE_URL}${path}`, { ...options, headers });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(payload.message || payload.error || 'Request failed');
    return payload as T;
  }

  function saveSession(nextAccess: string, nextRefresh?: string) {
    setAccessToken(nextAccess);
    localStorage.setItem('gateway_access_token', nextAccess);
    if (nextRefresh) {
      setRefreshToken(nextRefresh);
      localStorage.setItem('gateway_refresh_token', nextRefresh);
    }
  }

  function clearSession() {
    setAccessToken('');
    setRefreshToken('');
    setUser(null);
    localStorage.removeItem('gateway_access_token');
    localStorage.removeItem('gateway_refresh_token');
  }

  async function loadMe() {
    if (!accessToken) return;
    try {
      const result = await api<{ data: User }>('/auth/me');
      setUser(result.data);
    } catch {
      clearSession();
    }
  }

  useEffect(() => {
    loadMe();
  }, [accessToken]);

  async function handleLogin(email: string, password: string) {
    setLoading(true);
    setNotice(null);
    try {
      const result = await api<{ data: { accessToken: string; refreshToken: string; user: User } }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      saveSession(result.data.accessToken, result.data.refreshToken);
      setUser(result.data.user);
      setNotice({ type: 'success', text: 'Signed in successfully.' });
    } catch (error) {
      setNotice({ type: 'error', text: error instanceof Error ? error.message : 'Login failed' });
    } finally {
      setLoading(false);
    }
  }

  async function handleLogout() {
    try {
      if (refreshToken) {
        await api('/auth/logout', { method: 'POST', body: JSON.stringify({ refreshToken }) });
      }
    } finally {
      clearSession();
    }
  }

  if (!user) {
    return <LoginScreen loading={loading} notice={notice} onLogin={handleLogin} />;
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark">GD</span>
          <div>
            <strong>Gateway Docs</strong>
            <small>Gateway Group of Institutions</small>
          </div>
        </div>
        <nav>
          {[
            ['dashboard', 'Dashboard'],
            ['documents', 'Documents'],
            ['upload', 'Upload'],
            ['masters', 'Departments & Categories'],
            ['users', 'Users'],
            ['notifications', 'Notifications'],
            ['audit', 'Audit Logs'],
          ].map(([id, label]) => (
            <button
              key={id}
              className={activeView === id ? 'active' : ''}
              onClick={() => setActiveView(id)}
              disabled={(id === 'upload' && !isEditor(user)) || (['users', 'audit'].includes(id) && !isAdmin(user))}
            >
              {label}
            </button>
          ))}
        </nav>
      </aside>

      <main>
        <header className="topbar">
          <div>
            <p>{user.role.replace(/_/g, ' ')}</p>
            <h1>{activeView === 'masters' ? 'Departments & Categories' : activeView}</h1>
          </div>
          <div className="profile">
            <span>{user.firstName} {user.lastName}</span>
            <button className="secondary" onClick={handleLogout}>Sign out</button>
          </div>
        </header>

        {notice && <div className={`notice ${notice.type}`}>{notice.text}</div>}

        {activeView === 'dashboard' && <Dashboard api={api} />}
        {activeView === 'documents' && <Documents api={api} user={user} setNotice={setNotice} />}
        {activeView === 'upload' && <UploadDocument api={api} setNotice={setNotice} />}
        {activeView === 'masters' && <Masters api={api} user={user} setNotice={setNotice} />}
        {activeView === 'users' && <Users api={api} setNotice={setNotice} />}
        {activeView === 'notifications' && <Notifications api={api} setNotice={setNotice} />}
        {activeView === 'audit' && <AuditLogs api={api} />}
      </main>
    </div>
  );
}

function LoginScreen({
  loading,
  notice,
  onLogin,
}: {
  loading: boolean;
  notice: Notice | null;
  onLogin: (email: string, password: string) => void;
}) {
  const [email, setEmail] = useState('admin@gatewaygroup.edu.in');
  const [password, setPassword] = useState('ChangeMe@123');

  return (
    <div className="login-page">
      <form
        className="login-card"
        onSubmit={(event) => {
          event.preventDefault();
          onLogin(email, password);
        }}
      >
        <span className="brand-mark large">GD</span>
        <h1>Gateway Docs</h1>
        <p>Institutional document management for Gateway Group of Institutions</p>
        {notice && <div className={`notice ${notice.type}`}>{notice.text}</div>}
        <label>
          Email address
          <input value={email} onChange={(event) => setEmail(event.target.value)} type="email" required />
        </label>
        <label>
          Password
          <input value={password} onChange={(event) => setPassword(event.target.value)} type="password" required />
        </label>
        <button type="submit" disabled={loading}>{loading ? 'Signing in...' : 'Sign in'}</button>
      </form>
    </div>
  );
}

function Dashboard({ api }: { api: <T>(path: string, options?: RequestInit) => Promise<T> }) {
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api<{ data: any }>('/dashboard/stats').then((result) => setData(result.data)).catch((err) => setError(err.message));
  }, []);

  if (error) return <EmptyState title="Dashboard could not load" text={error} />;
  if (!data) return <EmptyState title="Loading dashboard" text="Fetching latest document activity." />;

  const summary = data.summary || {};
  const stats = [
    ['Total Documents', summary.totalDocuments],
    ['Published', summary.publishedCount],
    ['Drafts', summary.draftCount],
    ['Archived', summary.archivedCount],
    ['Departments', summary.totalDepartments],
    ['Users', summary.totalUsers],
  ];

  return (
    <section className="stack">
      <div className="stats-grid">
        {stats.map(([label, value]) => (
          <article className="stat" key={label}>
            <span>{label}</span>
            <strong>{value ?? 0}</strong>
          </article>
        ))}
      </div>
      <div className="two-column">
        <Panel title="Recent Documents">
          <Table
            columns={['Title', 'Status', 'Department', 'Created']}
            rows={(data.recentDocuments || []).map((doc: DocumentItem) => [
              doc.title,
              <Badge key="status" value={doc.status} />,
              doc.department?.name || '-',
              formatDate(doc.createdAt),
            ])}
          />
        </Panel>
        <Panel title="Top Viewed">
          <Table
            columns={['Title', 'Views', 'Downloads']}
            rows={(data.topViewed || []).map((doc: DocumentItem) => [doc.title, doc.viewCount || 0, doc.downloadCount || 0])}
          />
        </Panel>
      </div>
    </section>
  );
}

function Documents({
  api,
  user,
  setNotice,
}: {
  api: <T>(path: string, options?: RequestInit) => Promise<T>;
  user: User;
  setNotice: (notice: Notice) => void;
}) {
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [selected, setSelected] = useState<DocumentItem | null>(null);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');

  async function load() {
    const params = new URLSearchParams({ limit: '30' });
    if (query) params.set('q', query);
    if (status) params.set('status', status);
    const result = await api<{ data: DocumentItem[] }>(`/documents?${params}`);
    setDocuments(result.data);
  }

  useEffect(() => {
    load().catch((error) => setNotice({ type: 'error', text: error.message }));
  }, []);

  async function openDocument(id: string) {
    const result = await api<{ data: DocumentItem }>(`/documents/${id}`);
    setSelected(result.data);
  }

  async function action(id: string, name: 'publish' | 'archive' | 'restore') {
    await api(`/documents/${id}/${name}`, { method: 'POST' });
    setNotice({ type: 'success', text: `Document ${name} action completed.` });
    await load();
  }

  async function download(id: string) {
    const result = await api<{ data: { fileUrl?: string } }>(`/documents/${id}/download`, { method: 'POST' });
    if (result.data.fileUrl) window.open(result.data.fileUrl, '_blank');
  }

  return (
    <section className="stack">
      <div className="toolbar">
        <input placeholder="Search documents" value={query} onChange={(event) => setQuery(event.target.value)} />
        <select value={status} onChange={(event) => setStatus(event.target.value)}>
          <option value="">All statuses</option>
          {statuses.map((item) => <option key={item} value={item}>{item}</option>)}
        </select>
        <button onClick={() => load()}>Search</button>
      </div>
      <Panel title="Documents">
        <Table
          columns={['Title', 'Status', 'Category', 'Department', 'Actions']}
          rows={documents.map((doc) => [
            <button className="link" key="title" onClick={() => openDocument(doc.id)}>{doc.title}</button>,
            <Badge key="status" value={doc.status} />,
            doc.category?.name || '-',
            doc.department?.name || '-',
            <div className="row-actions" key="actions">
              <button className="secondary" onClick={() => download(doc.id)}>Download</button>
              {isAdmin(user) && doc.status !== 'PUBLISHED' && <button onClick={() => action(doc.id, 'publish')}>Publish</button>}
              {isAdmin(user) && doc.status !== 'ARCHIVED' && <button className="secondary" onClick={() => action(doc.id, 'archive')}>Archive</button>}
              {isAdmin(user) && doc.status === 'ARCHIVED' && <button className="secondary" onClick={() => action(doc.id, 'restore')}>Restore</button>}
            </div>,
          ])}
        />
      </Panel>
      {selected && (
        <Panel title={selected.title}>
          <div className="detail-grid">
            <p><strong>Status</strong><span>{selected.status}</span></p>
            <p><strong>Category</strong><span>{selected.category?.name || '-'}</span></p>
            <p><strong>Department</strong><span>{selected.department?.name || '-'}</span></p>
            <p><strong>File</strong><span>{selected.currentVersion?.fileName || '-'}</span></p>
          </div>
          <p>{selected.description || 'No description added.'}</p>
        </Panel>
      )}
    </section>
  );
}

function UploadDocument({
  api,
  setNotice,
}: {
  api: <T>(path: string, options?: RequestInit) => Promise<T>;
  setNotice: (notice: Notice) => void;
}) {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);

  useEffect(() => {
    Promise.all([
      api<{ data: Department[] }>('/departments'),
      api<{ data: Category[] }>('/categories'),
    ]).then(([dept, cat]) => {
      setDepartments(dept.data);
      setCategories(cat.data);
    }).catch((error) => setNotice({ type: 'error', text: error.message }));
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const tags = String(form.get('tags') || '').split(',').map((tag) => tag.trim()).filter(Boolean);
    form.delete('tags');
    tags.forEach((tag) => form.append('tags', tag));
    try {
      await api('/documents', { method: 'POST', body: form });
      event.currentTarget.reset();
      setNotice({ type: 'success', text: 'Document uploaded as draft.' });
    } catch (error) {
      setNotice({ type: 'error', text: error instanceof Error ? error.message : 'Upload failed' });
    }
  }

  return (
    <Panel title="Upload Document">
      <form className="form-grid" onSubmit={submit}>
        <label>Title<input name="title" required /></label>
        <label>Keywords<input name="keywords" placeholder="admission, policy, notice" /></label>
        <label>Department<select name="departmentId"><option value="">None</option>{departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select></label>
        <label>Category<select name="categoryId"><option value="">None</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
        <label className="wide">Description<textarea name="description" rows={4} /></label>
        <label>Tags<input name="tags" placeholder="comma separated" /></label>
        <label>Allowed Roles<select name="allowedRoles" multiple defaultValue={roles}>{roles.map((role) => <option key={role} value={role}>{role}</option>)}</select></label>
        <label className="check"><input type="checkbox" name="isConfidential" value="true" /> Confidential</label>
        <label className="wide">File<input type="file" name="file" required /></label>
        <button type="submit">Upload Document</button>
      </form>
    </Panel>
  );
}

function Masters({
  api,
  user,
  setNotice,
}: {
  api: <T>(path: string, options?: RequestInit) => Promise<T>;
  user: User;
  setNotice: (notice: Notice) => void;
}) {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);

  async function load() {
    const [dept, cat] = await Promise.all([
      api<{ data: Department[] }>('/departments'),
      api<{ data: Category[] }>('/categories'),
    ]);
    setDepartments(dept.data);
    setCategories(cat.data);
  }

  useEffect(() => {
    load().catch((error) => setNotice({ type: 'error', text: error.message }));
  }, []);

  async function createDepartment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    await api('/departments', { method: 'POST', body: JSON.stringify(values) });
    event.currentTarget.reset();
    setNotice({ type: 'success', text: 'Department created.' });
    await load();
  }

  async function createCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    await api('/categories', { method: 'POST', body: JSON.stringify(values) });
    event.currentTarget.reset();
    setNotice({ type: 'success', text: 'Category created.' });
    await load();
  }

  return (
    <section className="two-column">
      <Panel title="Departments">
        {user.role === 'SUPER_ADMIN' && (
          <form className="compact-form" onSubmit={createDepartment}>
            <input name="name" placeholder="Department name" required />
            <input name="code" placeholder="Code" required />
            <button>Create</button>
          </form>
        )}
        <Table columns={['Name', 'Code', 'Docs', 'Users']} rows={departments.map((d) => [d.name, d.code, d._count?.documents || 0, d._count?.users || 0])} />
      </Panel>
      <Panel title="Categories">
        {isAdmin(user) && (
          <form className="compact-form" onSubmit={createCategory}>
            <input name="name" placeholder="Category name" required />
            <input name="description" placeholder="Description" />
            <button>Create</button>
          </form>
        )}
        <Table columns={['Name', 'Description', 'Docs']} rows={categories.map((c) => [c.name, c.description || '-', c._count?.documents || 0])} />
      </Panel>
    </section>
  );
}

function Users({ api, setNotice }: { api: <T>(path: string, options?: RequestInit) => Promise<T>; setNotice: (notice: Notice) => void }) {
  const [users, setUsers] = useState<User[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);

  async function load() {
    const [userResult, deptResult] = await Promise.all([
      api<{ data: User[] }>('/users?limit=50'),
      api<{ data: Department[] }>('/departments'),
    ]);
    setUsers(userResult.data);
    setDepartments(deptResult.data);
  }

  useEffect(() => {
    load().catch((error) => setNotice({ type: 'error', text: error.message }));
  }, []);

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    await api('/users', { method: 'POST', body: JSON.stringify(values) });
    event.currentTarget.reset();
    setNotice({ type: 'success', text: 'User created.' });
    await load();
  }

  return (
    <section className="stack">
      <Panel title="Create User">
        <form className="form-grid" onSubmit={create}>
          <label>Email<input name="email" type="email" required /></label>
          <label>Password<input name="password" type="password" required /></label>
          <label>First Name<input name="firstName" required /></label>
          <label>Last Name<input name="lastName" required /></label>
          <label>Role<select name="role">{roles.map((role) => <option key={role} value={role}>{role}</option>)}</select></label>
          <label>Department<select name="departmentId"><option value="">None</option>{departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select></label>
          <button>Create User</button>
        </form>
      </Panel>
      <Panel title="Users">
        <Table columns={['Name', 'Email', 'Role', 'Department', 'Active']} rows={users.map((u) => [`${u.firstName} ${u.lastName}`, u.email, u.role, u.department?.name || '-', u.isActive === false ? 'No' : 'Yes'])} />
      </Panel>
    </section>
  );
}

function Notifications({ api, setNotice }: { api: <T>(path: string, options?: RequestInit) => Promise<T>; setNotice: (notice: Notice) => void }) {
  const [items, setItems] = useState<any[]>([]);
  const [unread, setUnread] = useState(0);

  async function load() {
    const result = await api<{ data: any[]; unreadCount: number }>('/notifications');
    setItems(result.data);
    setUnread(result.unreadCount);
  }

  useEffect(() => {
    load().catch((error) => setNotice({ type: 'error', text: error.message }));
  }, []);

  async function readAll() {
    await api('/notifications/read-all', { method: 'POST' });
    setNotice({ type: 'success', text: 'Notifications marked as read.' });
    await load();
  }

  return (
    <Panel title={`Notifications (${unread} unread)`}>
      <button className="secondary inline-action" onClick={readAll}>Mark all read</button>
      <Table columns={['Title', 'Message', 'Read', 'Date']} rows={items.map((n) => [n.title || n.type, n.message || '-', n.isRead ? 'Yes' : 'No', formatDate(n.createdAt)])} />
    </Panel>
  );
}

function AuditLogs({ api }: { api: <T>(path: string, options?: RequestInit) => Promise<T> }) {
  const [logs, setLogs] = useState<any[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    api<{ data: any[] }>('/audit-logs?limit=50').then((result) => setLogs(result.data)).catch((err) => setError(err.message));
  }, []);

  if (error) return <EmptyState title="Audit logs could not load" text={error} />;
  return (
    <Panel title="Audit Logs">
      <Table columns={['Action', 'Entity', 'User', 'Date']} rows={logs.map((log) => [log.action, log.entityType || '-', log.user?.email || 'System', formatDate(log.createdAt)])} />
    </Panel>
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="panel">
      <h2>{title}</h2>
      {children}
    </section>
  );
}

function Table({ columns, rows }: { columns: string[]; rows: React.ReactNode[][] }) {
  if (!rows.length) return <p className="muted">No records found.</p>;
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>{columns.map((column) => <th key={column}>{column}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={index}>{row.map((cell, cellIndex) => <td key={cellIndex}>{cell}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Badge({ value }: { value?: string }) {
  return <span className={`badge ${(value || '').toLowerCase()}`}>{value || 'UNKNOWN'}</span>;
}

function EmptyState({ title, text }: { title: string; text: string }) {
  return (
    <section className="empty-state">
      <h2>{title}</h2>
      <p>{text}</p>
    </section>
  );
}

export default App;
