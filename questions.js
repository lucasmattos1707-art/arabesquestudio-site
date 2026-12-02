window.arabesqueTeachingQuestionsReady = new Promise(resolve => {
  if (window.arabesqueTeachingQuestions) return resolve();
  const script = document.createElement('script');
  script.src = '/admin/questions.js';
  script.onload = resolve;
  script.onerror = resolve;
  document.head.append(script);
});
