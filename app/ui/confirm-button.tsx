'use client';

// A submit button that asks "Are you sure?" first. Put it inside a <form>
// whose action does something that can't be undone.
export default function ConfirmButton({
  message,
  children,
  ...rest
}: { message: string } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="submit"
      {...rest}
      onClick={(event) => {
        if (!window.confirm(message)) {
          event.preventDefault();
        }
      }}
    >
      {children}
    </button>
  );
}
