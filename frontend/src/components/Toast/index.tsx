import { FC } from "react";
import { Slide, ToastContainer, TypeOptions } from "react-toastify";

// Значки статусов в палитре Orbio
const ToastIcon: FC<{ type: TypeOptions }> = ({ type }) => {
  const color = type === "success" ? "#65CF4D" : type === "error" ? "#CB3E6B" : "#ffffff";

  return (
    <svg width="22" height="22" viewBox="0 0 22 22" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="11" cy="11" r="11" fill={color} fillOpacity="0.16" />
      {type === "success" && <path d="M6.5 11.4l3 3 6-6.4" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />}
      {type === "error" && <path d="M7.6 7.6l6.8 6.8M14.4 7.6l-6.8 6.8" stroke={color} strokeWidth="2" strokeLinecap="round" />}
      {(type === "info" || type === "warning" || type === "default") && (
        <path d="M11 10v5M11 7.2v.1" stroke={color} strokeWidth="2" strokeLinecap="round" />
      )}
    </svg>
  );
};

const Toast: FC = () => {
  return (
    <ToastContainer
      toastClassName={"toast"}
      className={"toastContainer"}
      position="top-center"
      limit={3}
      autoClose={3200}
      closeOnClick
      closeButton={false}
      hideProgressBar
      newestOnTop
      draggable
      icon={({ type }) => <ToastIcon type={type} />}
      pauseOnHover={false}
      pauseOnFocusLoss={false}
      theme="dark"
      transition={Slide}
    />
  );
};

export default Toast;
