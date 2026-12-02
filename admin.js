Promise.resolve(window.arabesqueTeachingQuestionsReady).then(() => {
  const script = document.createElement('script');
  script.src = '/admin/admin.js';
  document.head.append(script);
});
