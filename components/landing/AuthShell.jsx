// Frame for the login and register pages: the hero's background, a centred column,
// and room at the top for the fixed navbar.
export default function AuthShell({ title, children }) {
  return (
    <div className="hero-bg flex min-h-dvh items-start justify-center px-5 pb-20 pt-28 sm:items-center sm:pt-32">
      <div className="w-full max-w-md">
        <h1 className="mb-6 text-center text-3xl font-extrabold text-balance">{title}</h1>
        {children}
      </div>
    </div>
  );
}

// Shared look for the inline links and the form-level error
export const authLink = "font-semibold text-accent underline-offset-4 hover:underline";
export const formError = "rounded-xl bg-danger/12 px-3 py-2 text-sm text-danger";
