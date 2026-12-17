import { useEffect, useRef } from "react";
import { icons } from "./icons";
export function Icon({ name }: { name: string }) {
  return (
    <svg
      className="app-icon"
      viewBox="0 96 960 960"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      <path d={icons[name]} />
    </svg>
  );
}
export function Button({
  icon,
  primary,
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  icon?: string;
  primary?: boolean;
}) {
  return (
    <button
      type="button"
      {...props}
      className={
        "btn " +
        (primary ? "skeuo-btn-primary text-white" : "skeuo-btn") +
        " " +
        (props.className || "")
      }
    >
      {icon && <Icon name={icon} />}
      {children}
    </button>
  );
}
export function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={close}
      className="skeuo-card panel m-auto w-[min(94vw,480px)] text-inherit"
    >
      <div className="line">
        <h2>{title}</h2>
        <Button aria-label="Close" icon="close" onClick={close} />
      </div>
      {children}
    </dialog>
  );
}
export function Metric({
  label,
  value,
  icon,
  note,
}: {
  label: string;
  value: React.ReactNode;
  icon: string;
  note?: string;
}) {
  return (
    <article
      className={
        "skeuo-card rounded-lg flex gap-3 " +
        (note
          ? "p-4 lg:p-6 flex-col justify-between"
          : "p-3 lg:p-4 items-center")
      }
    >
      <div className={note ? "line" : "contents"}>
        {note && <h2 className="metric-title">{label}</h2>}
        <span
          className={
            "skeuo-icon-socket text-light-primary dark:text-dark-primary rounded-md grid place-items-center shrink-0 " +
            (note ? "w-8 h-8" : "w-9 h-9 lg:w-11 lg:h-11")
          }
        >
          <Icon name={icon} />
        </span>
      </div>
      <div className="min-w-0">
        {!note && <h2 className="metric-title">{label}</h2>}
        <p
          className={
            "font-headline break-words tabular-nums " +
            (note ? "text-[26px] lg:text-display-md" : "text-headline-lg")
          }
        >
          {value}
        </p>
        {note && <small>{note}</small>}
      </div>
    </article>
  );
}
export function Alert({ message }: { message: string }) {
  return message ? (
    <p role="alert" className="text-light-error dark:text-dark-error">
      {message}
    </p>
  ) : null;
}
export function errorText(e: unknown) {
  return e instanceof Error ? e.message : "Could not complete the operation.";
}
