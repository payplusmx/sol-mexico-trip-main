import React from "react";
import { Outlet } from "react-router-dom";
import Entrance from "@/pages/Entrance";
import { Navbar } from "@/components/Navbar";

export const EntranceGate: React.FC = () => {
  const [confirmed, setConfirmed] = React.useState(false);

  React.useEffect(() => {
    const v = sessionStorage.getItem("entrance-confirmed");
    setConfirmed(v === "true");
  }, []);

  const handleConfirm = () => {
    sessionStorage.setItem("entrance-confirmed", "true");
    setConfirmed(true);
  };

  if (!confirmed) {
    return <Entrance onConfirm={handleConfirm} />;
  }

  return (
    <>
      <Navbar />
      <Outlet />
    </>
  );
};

export default EntranceGate;
