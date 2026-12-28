contentReady.then((content) => {
  document.getElementById('about').textContent = content.about?.text ?? window.ABOUT;
});
