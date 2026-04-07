const input = document.getElementById('username');
const status = document.getElementById('status');

chrome.storage.sync.get({ username: '' }, ({ username }) => {
  input.value = username;
});

document.getElementById('save').addEventListener('click', () => {
  const val = input.value.trim().replace(/^@/, '');
  if (!val) return;
  chrome.storage.sync.set({ username: val }, () => {
    status.textContent = 'Saved!';
    setTimeout(() => { status.textContent = ''; }, 1500);
  });
});
