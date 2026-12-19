// Page width and side gutters, matching the EduHero layout (1280px, 20px / 32px)
export default function Container({ as: Tag = "div", className = "", ...props }) {
  return <Tag className={`mx-auto w-full max-w-[1280px] px-5 sm:px-8 ${className}`} {...props} />;
}
