const page = document.body.dataset.page;
const main = document.getElementById('main');
const param = new URLSearchParams(location.search).get('id');
let me;

// Text is always added as text nodes, so user content cannot inject HTML.
function h(tag, props = {}, ...kids) {
  const el = Object.assign(document.createElement(tag), props);
  el.append(...kids.flat().filter(k => k || k === 0));
  return el;
}
function toast(message, bad) {
  const t = document.getElementById('toast');
  t.textContent = message;
  t.className = bad ? 'show bad' : 'show';
  clearTimeout(t.timer);
  t.timer = setTimeout(() => (t.className = ''), 3500);
}
const run = async (fn, control) => {
  if (control) control.disabled = true;
  try { await fn(); } catch (err) { toast(err.message, true); }
  if (control) control.disabled = false;
};
const button = (label, onClick, className = '') => h('button', { type: 'button', textContent: label, className, onclick: e => run(() => onClick(e.target), e.target) });
const link = (u, ...kids) => h('a', { href: `profile.html?id=${u._id}` }, ...kids);
const avatar = u => (u.profilePicture
  ? h('img', { src: media(u.profilePicture), alt: '', className: 'avatar' })
  : h('span', { className: 'avatar', textContent: u.name[0].toUpperCase() }));
const who = (u, note) => h('div', { className: 'who' }, link(u, avatar(u)), h('div', {}, link(u, h('strong', { textContent: u.name })), h('small', { textContent: `@${u.username}${note ? ', ' + note : ''}` })));
const date = d => new Date(d).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
const empty = text => h('p', { className: 'empty', textContent: text });
const input = (name, label, type = 'text', props = {}) => h('label', {}, label, h(type === 'textarea' ? 'textarea' : 'input', { name, ...(type !== 'textarea' && { type }), ...props }));
const fileInput = (name, label) => {
  const preview = h('img', { className: 'preview', hidden: true, alt: 'Selected image preview' });
  const field = input(name, label, 'file', { accept: 'image/jpeg,image/png,image/webp' });
  field.lastChild.onchange = e => {
    const file = e.target.files[0];
    preview.hidden = !file;
    if (file) preview.src = URL.createObjectURL(file);
  };
  return h('div', {}, field, preview);
};
function form(label, fields, submit) {
  const send = h('button', { textContent: label, className: 'primary' });
  return h('form', { className: 'card', onsubmit: e => { e.preventDefault(); run(() => submit(new FormData(e.target), e.target), send); } }, fields, send);
}
// Loads a paged list with a "Load more" button.
async function paged(path, key, render, message) {
  const box = h('div'), items = h('div');
  let n = 1;
  const more = button('Load more', () => load(++n));
  async function load(p) {
    const list = (await api(`${path}${path.includes('?') ? '&' : '?'}page=${p}&limit=20`))[key];
    items.append(...list.map(render));
    more.hidden = list.length < 20;
    if (p === 1 && !list.length) items.append(empty(message));
  }
  await load(1);
  box.append(items, more);
  return box;
}

function postCard(p) {
  const card = h('article', { className: 'card' });
  const mine = p.user._id === me._id;
  const content = h('p', { className: 'text', textContent: p.content });
  const comments = h('div', { hidden: true });
  let count = p.commentCount, loaded = false;
  const toggle = button(`Comments (${count})`, async () => {
    comments.hidden = !comments.hidden;
    if (loaded) return;
    const list = h('div');
    const add = c => {
      const row = h('div', { className: 'comment' }, who(c.user, date(c.createdAt)), h('p', { className: 'text', textContent: c.text }));
      if (c.user._id === me._id) row.append(button('Delete', async () => {
        if (!confirm('Delete this comment?')) return;
        await api(`/comments/${c._id}`, 'DELETE');
        row.remove();
        toggle.textContent = `Comments (${--count})`;
      }, 'danger'));
      list.querySelector('.empty')?.remove();
      list.append(row);
    };
    const all = [];
    for (let n = 1, batch = { length: 50 }; batch.length === 50; n++) {
      batch = (await api(`/posts/${p.id}/comments?limit=50&page=${n}`)).comments;
      all.push(...batch);
    }
    all.forEach(add);
    if (!all.length) list.append(empty('No comments yet.'));
    comments.append(list, form('Comment', [input('text', 'Add a comment', 'text', { required: true, maxLength: 500 })], async (data, el) => {
      add((await api(`/posts/${p.id}/comments`, 'POST', { text: data.get('text') })).comment);
      toggle.textContent = `Comments (${++count})`;
      el.reset();
    }));
    loaded = true;
  });
  const likeLabel = () => `${p.liked ? '♥ Liked' : '♡ Like'} (${p.likeCount})`;
  const like = button(likeLabel(), async el => {
    Object.assign(p, await api(`/posts/${p.id}/like`, 'POST'));
    el.textContent = likeLabel();
    el.classList.toggle('on', p.liked);
  }, p.liked ? 'on' : '');
  const actions = h('div', { className: 'actions' }, like, toggle);
  if (mine) actions.append(
    button('Edit', () => {
      if (card.querySelector('.editor')) return;
      const editor = form('Save changes', [input('content', 'Edit post', 'textarea', { value: p.content, maxLength: 2000 })], async data => {
        p.content = (await api(`/posts/${p.id}`, 'PUT', { content: data.get('content') })).post.content;
        content.textContent = p.content;
        editor.remove();
        toast('Post updated');
      });
      editor.classList.add('editor');
      editor.append(button('Cancel', () => editor.remove()));
      content.after(editor);
    }),
    button('Delete', async () => {
      if (!confirm('Delete this post and its comments?')) return;
      await api(`/posts/${p.id}`, 'DELETE');
      card.remove();
      toast('Post deleted');
    }, 'danger'));
  card.append(who(p.user, date(p.createdAt)), content);
  if (p.image) card.append(h('img', { src: media(p.image), alt: 'Post image', className: 'photo' }));
  card.append(actions, comments);
  return card;
}

const composer = () => form('Publish', [input('content', "What's on your mind?", 'textarea', { maxLength: 2000 }), fileInput('image', 'Image (optional, up to 2 MB)')], async data => {
  if (!data.get('content').trim() && !data.get('image').size) throw new Error('Write something or choose an image');
  if (!data.get('image').size) data.delete('image');
  await api('/posts', 'POST', data);
  location.href = 'index.html';
});

const followButton = (u, onChange) => {
  const label = () => (u.isFollowing ? 'Unfollow' : 'Follow');
  return button(label(), async el => {
    const res = await api(`/users/${u._id}/follow`, 'POST');
    u.isFollowing = res.following;
    el.textContent = label();
    onChange(res.followersCount);
  }, 'primary');
};
function userCard(u) {
  const count = h('span', { textContent: `${u.followersCount} followers` });
  return h('div', { className: 'card row' }, who(u), count, u._id !== me._id && followButton(u, n => (count.textContent = `${n} followers`)));
}

const views = {
  index: async () => main.replaceChildren(h('h1', { textContent: 'Your feed' }), composer(), await paged('/posts', 'posts', postCard, 'No posts yet. Publish the first one.')),
  'create-post': async () => main.replaceChildren(h('h1', { textContent: 'Create post' }), composer()),
  login: async () => auth('Log in', [input('identifier', 'Email or username', 'text', { required: true }), input('password', 'Password', 'password', { required: true })], 'login', h('a', { href: 'register.html', textContent: 'Create an account' })),
  register: async () => auth('Register', [
    input('name', 'Full name', 'text', { required: true, maxLength: 60 }),
    input('username', 'Username (letters, numbers, _)', 'text', { required: true, pattern: '[A-Za-z0-9_]{3,20}' }),
    input('email', 'Email', 'email', { required: true }),
    input('password', 'Password (8+ characters)', 'password', { required: true, minLength: 8 }),
    input('confirmPassword', 'Confirm password', 'password', { required: true }),
  ], 'register', h('a', { href: 'login.html', textContent: 'I already have an account' })),
  discover: async () => {
    const results = h('div');
    let latest = 0;
    const search = async q => {
      const id = ++latest;
      const list = await paged(`/users?q=${encodeURIComponent(q)}`, 'users', userCard, 'No users found.');
      if (id === latest) results.replaceChildren(list);
    };
    const box = input('q', 'Search by name or username', 'search');
    let timer;
    box.lastChild.oninput = e => { clearTimeout(timer); timer = setTimeout(() => run(() => search(e.target.value)), 300); };
    main.replaceChildren(h('h1', { textContent: 'Discover people' }), box, results);
    await search('');
  },
  profile: async () => {
    const id = param || me._id;
    const { user } = await api(`/users/${encodeURIComponent(id)}`);
    const list = h('div');
    const show = async kind => list.replaceChildren(h('h2', { textContent: kind }), await paged(`/users/${user._id}/${kind.toLowerCase()}`, 'users', u => h('div', { className: 'card' }, who(u)), 'Nobody here yet.'));
    const followers = button('', () => show('Followers'));
    const setCount = n => (followers.textContent = `${n} followers`);
    setCount(user.followersCount);
    const head = h('section', { className: 'card' }, who(user), h('p', { className: 'text', textContent: user.bio }),
      h('div', { className: 'actions' }, followers, button(`${user.followingCount} following`, () => show('Following')), h('span', { textContent: `${user.postsCount} posts` })),
      user._id === me._id ? h('a', { href: 'edit-profile.html', textContent: 'Edit profile' }) : followButton(user, setCount));
    main.replaceChildren(head, list, await paged(`/users/${user._id}/posts`, 'posts', postCard, 'No posts yet.'));
  },
  'edit-profile': async () => main.replaceChildren(h('h1', { textContent: 'Edit profile' }), form('Save changes', [
    input('name', 'Full name', 'text', { value: me.name, required: true, maxLength: 60 }),
    input('username', 'Username', 'text', { value: me.username, required: true }),
    input('bio', 'Bio', 'textarea', { value: me.bio, maxLength: 200 }),
    fileInput('avatar', 'Profile picture (up to 2 MB)'),
  ], async data => {
    if (!data.get('avatar').size) data.delete('avatar');
    await api('/users/profile', 'PUT', data);
    location.href = 'profile.html';
  })),
};

function auth(title, fields, route, other) {
  main.replaceChildren(h('h1', { textContent: title }), form(title, fields, async data => {
    const { token } = await api(`/auth/${route}`, 'POST', Object.fromEntries(data));
    localStorage.setItem('token', token);
    location.href = 'index.html';
  }), other);
}

(async () => {
  const guest = page === 'login' || page === 'register';
  if (guest && getToken()) return (location.href = 'index.html');
  if (!guest && !getToken()) return (location.href = 'login.html');
  const item = (p, text) => h('a', { href: `${p}.html`, textContent: text, className: p === page ? 'on' : '' });
  document.getElementById('nav').append(...(guest
    ? [item('login', 'Log in'), item('register', 'Register')]
    : [item('index', 'Home'), item('discover', 'Discover'), item('create-post', 'Post'), item('profile', 'Profile'), button('Log out', () => { if (confirm('Log out?')) logout(); })]));
  try {
    if (!guest) me = (await api('/auth/me')).user;
    await views[page]();
  } catch (err) {
    main.replaceChildren(empty(err.message), button('Try again', () => location.reload()));
  }
})();
