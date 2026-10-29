window.Components = {
  mount(root = document) {
    Object.entries(window.MickaComponents || {}).forEach(([name, html]) => {
      const target = root.querySelector(`[data-component="${name}"]`);
      if (!target) return;
      const template = document.createElement("template");
      template.innerHTML = html;
      target.replaceWith(template.content);
    });
  },
};
