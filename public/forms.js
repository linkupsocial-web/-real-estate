document.addEventListener("submit", async event => {
  const form = event.target;
  if (!form.matches(".wpcf7-form")) return;
  await saveInquiry(event);
}, true);

async function saveInquiry(event) {
  const form = event.target;
  event.preventDefault();
  form.querySelectorAll('[aria-required="true"]').forEach(field => field.required = true);
  if (!form.reportValidity() || form.dataset.busy) return;
  const fields = Object.fromEntries([...new FormData(form)].filter(([name]) => !name.startsWith("_")));
  let status = form.querySelector("output");
  if (!status) {
    status = document.createElement("output");
    form.append(status);
  }
  form.dataset.busy = "1";
  status.textContent = "Saving...";
  try {
    const result = await fetch("/api/inquiry", {
      method: "POST", headers: {"Content-Type":"application/json"}, body: JSON.stringify(fields)
    });
    if (!result.ok) throw Error();
    form.reset();
    status.textContent = "Thank you. Your inquiry has been recorded.";
  } catch {
    status.textContent = "Could not save your inquiry. Check your email address and try again.";
  } finally {
    delete form.dataset.busy;
  }
}

function search(){
document.addEventListener("submit", async event => {
  const form = event.target;
  if (!form.matches('[role="search"]')) return;
  event.preventDefault();
  const query = form.querySelector('[name="s"]').value.trim().toLowerCase();
  const pages = await fetch("/search.json").then(response => response.json());
  const results = document.createElement("div");
  results.className = "search-results-local";
  results.style.cssText = "background:white;color:black;padding:1rem;max-height:40vh;overflow:auto";
  for (const [url,title] of pages) {
    if (!title.toLowerCase().includes(query)) continue;
    const link = document.createElement("a");
    link.href = url;
    link.textContent = title;
    link.style.cssText = "display:block;color:inherit;padding:6px";
    results.append(link);
  }
  if (!results.children.length) results.textContent = "No matching pages";
  form.parentElement.querySelector(".search-results-local")?.remove();
  form.after(results);
});
}
search();

document.addEventListener("DOMContentLoaded", () => {
  const host = document.createElement("div");
  const root = host.attachShadow({ mode: "open" });
  root.innerHTML = `
    <style>
      :host { font: 15px/1.45 Arial,sans-serif; color:#16191d; }
      * { box-sizing:border-box }
      button { cursor:pointer; border:0; font:inherit; color:white; background:#203b56; transition:background .2s }
      button:hover { background:#365f83 }
      button:focus-visible {outline:3px solid #97bcda;outline-offset:3px}
      .tab { position:fixed; right:0; top:50%; transform:translateY(-50%); z-index:2147483000;
        writing-mode:vertical-rl; padding:20px 14px; border-radius:10px 0 0 10px;
        display:flex; align-items:center; gap:11px; letter-spacing:.07em; font-size:14px;
        box-shadow:0 4px 24px #101d2b40; border:1px solid #ffffff50; border-right:none }
      dialog { inset:0 0 0 auto; position:fixed; margin:0; padding:0; width:min(460px,100%);
        height:100dvh; max-height:none; max-width:none; border:0; background:#faf9f6;
        color:#16191d; overscroll-behavior:contain; transform:translateX(100%);
        transition:transform .32s ease, display .32s allow-discrete, overlay .32s allow-discrete }
      dialog[open] { transform:none }
      dialog::backdrop {background:#0e18257d; backdrop-filter:blur(4px)}
      @starting-style { dialog[open] { transform:translateX(100%) } }
      header { position:relative; padding:42px 32px 24px; color:white;
        background:linear-gradient(#10223866,#0e1e30e8),url(/wp-content/uploads/2026/10/aerial-view-waterfront-house-firs-768x512.jpg) center 48%/cover }
      small {text-transform:uppercase; letter-spacing:.19em; font-size:11px}
      h2 {font:normal 38px/1.1 Georgia,serif; margin:10px 0 0}
      .close {position:absolute;top:14px;right:14px;border-radius:50%;width:42px;height:42px;
        font:26px/1 Arial;background:#11233599;border:1px solid #ffffff70}
      .close:hover {background:#112335}
      form {display:grid;gap:16px;padding:24px 32px max(24px,env(safe-area-inset-bottom))}
      p {margin:0;color:#515d68}
      label {font-weight:600;font-size:13px}
      span {color:#65717b;font-weight:400}
      input,textarea {display:block;width:100%;margin-top:6px;padding:12px 14px; background:white;
        color:#16191d;font:16px/1.35 Arial;border:1px solid #d5d8da;border-radius:6px;resize:vertical}
      input:focus,textarea:focus {outline:2px solid #2c4a6b;outline-offset:1px}
      .send {padding:15px 20px;display:flex;justify-content:space-between;border-radius:6px}
      form[data-busy] .send {opacity:.65;cursor:wait}
      output:not(:empty) {padding:12px;background:#e4ebef;color:#203b56;border-radius:6px}
      @media(max-width:520px){.tab{padding:15px 10px;font-size:13px}form,header{padding-inline:22px}}
      @media(prefers-reduced-motion:reduce){dialog{transition:none}}
    </style>
    <button class="tab" aria-haspopup="dialog">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
        <rect x="2" y="4" width="20" height="16" rx="3"/><path d="m3 6 9 7 9-7"/>
      </svg>Get Enquiry
    </button>
    <dialog aria-labelledby="enquiry-title">
      <header>
        <button class="close" aria-label="Close enquiry">&times;</button>
        <small>Residhora</small>
        <h2 id="enquiry-title">Get in touch</h2>
      </header>
      <form>
        <p>Ask about pricing, availability or a private tour.</p>
        <label>Full name<input name="name" autocomplete="name" placeholder="Your name" maxlength="100" required pattern=".*\\S.*"></label>
        <label>Phone number<input name="phone" type="tel" autocomplete="tel" placeholder="Your contact number" required maxlength="22" pattern="(?=(?:[^0-9]*[0-9]){7,15}[^0-9]*$)[0-9+ \\(\\)\\-]+"></label>
        <label>Email address<input name="email" type="email" autocomplete="email" placeholder="you@example.com" maxlength="254" required></label>
        <label>Message <span>(optional)</span><textarea name="message" rows="3" maxlength="1500" placeholder="What would you like to know?"></textarea></label>
        <button class="send">Send enquiry <b aria-hidden="true">&rarr;</b></button>
        <output aria-live="polite"></output>
      </form>
    </dialog>`;
  document.body.append(host);
  const drawer = root.querySelector("dialog");
  const form = root.querySelector("form");
  const page = document.documentElement;
  let previousOverflow;
  root.querySelector(".tab").onclick = () => {
    previousOverflow = page.style.overflow;
    page.style.overflow = "hidden";
    drawer.showModal();
  };
  root.querySelector(".close").onclick = () => drawer.close();
  drawer.onclick = event => {
    if (event.clientX < drawer.getBoundingClientRect().left) drawer.close();
  };
  drawer.onclose = () => { page.style.overflow = previousOverflow; };
  form.addEventListener("submit", saveInquiry);
  form.oninput = () => {
    if (!form.dataset.busy) form.querySelector("output").textContent = "";
  };
});
