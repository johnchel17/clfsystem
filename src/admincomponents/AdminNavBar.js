import { NavLink, useNavigate, useLocation } from "react-router-dom";
import React, { useState, useEffect } from "react";
import { getAuth, signOut } from "firebase/auth";
import { ref, get } from "firebase/database";
import { auth, database } from "../services/FirebaseService";
import Swal from "sweetalert2";

const AdminNavBar = () => {
  const location = useLocation();
  const [userName, setUserName] = useState("");
  const [photoURL, setPhotoURL] = useState("");

  const navigate = useNavigate();

  const handleSignOut = () => {
    signOut(auth)
      .then(() => {
        navigate("/admin"); // Redirect to login page after signing out
      })
      .catch((error) => {
        console.error("Sign-out error:", error);
      });
  };

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged(async (user) => {
      if (user) {
        const userEmail = user.email;

        setUserName(user.displayName || "User");
        setPhotoURL(user.photoURL || "assets/img/logo512.png");

        // Check if the user is staff
        const adminRef = ref(database, "admin");
        const snapshot = await get(adminRef);

        let isAdmin = false;
        snapshot.forEach((adminSnapshot) => {
          if (adminSnapshot.val().email === userEmail) {
            isAdmin = true;
          }
        });

        if (!isAdmin) {
          await auth.signOut();
          navigate("/admin"); // Redirect to home or login page
        }
      }
    });

    // Cleanup the listener when the component unmounts
    return () => unsubscribe();
  }, [navigate]);

  return (
    <>
      <nav className="main-header navbar navbar-expand navbar-white navbar-light">
        <ul className="navbar-nav">
          <li className="nav-item">
            <a className="nav-link" data-widget="pushmenu" role="button">
              <i className="fas fa-bars"></i>
            </a>
          </li>
        </ul>

        <ul className="navbar-nav ml-auto">
          <li className="nav-item">
            <a className="nav-link" data-widget="fullscreen" role="button">
              <i className="fas fa-expand-arrows-alt"></i>
            </a>
          </li>
        </ul>
      </nav>

      <aside className="main-sidebar sidebar-dark-primary elevation-4">
        <NavLink className="brand-link" to="/admin/dashboard">
          <img
            src="/assets/img/logo512.png"
            alt="Christ Life Academy"
            className="brand-image img-circle elevation-3"
          />
          <span className="brand-text font-weight-light">
            <strong>Christ Life</strong> Academy
          </span>
        </NavLink>

        <div className="sidebar">
          <div className="user-panel mt-3 pb-3 mb-3 d-flex">
            <div className="image">
              <img
                src={photoURL}
                className="img-circle elevation-2"
                alt="User Image"
              />
            </div>
            <div className="info">
              <a className="d-block">{userName}</a>
            </div>
          </div>

          <nav className="mt-2">
            <ul
              className="nav nav-pills nav-sidebar flex-column"
              data-widget="treeview"
              role="menu"
              data-accordion="false"
            >
              <li className="nav-item">
                <button className="nav-link" onClick={handleSignOut}>
                  <i className="nav-icon fas fa-power-off"></i>
                  <p>Sign Out</p>
                </button>
              </li>

              <li className="nav-header">Reports</li>

              <li className="nav-item">
                <NavLink
                  to="/admin/dashboard"
                  className={
                    location.pathname === "/admin/dashboard"
                      ? "nav-link active"
                      : "nav-link"
                  }
                >
                  <i className="nav-icon fas fa-tachometer-alt"></i>
                  <p>Dashboard</p>
                </NavLink>
              </li>

              <li className="nav-header">Manage</li>

              <li className="nav-item">
                <NavLink
                  to="/admin/attendance"
                  className={
                    location.pathname === "/admin/attendance"
                      ? "nav-link active"
                      : "nav-link"
                  }
                >
                  <i className="nav-icon fas fa-calendar"></i>
                  <p>Attendance</p>
                </NavLink>
              </li>

              <li className="nav-item">
                <NavLink
                  to="/admin/employee"
                  className={
                    location.pathname === "/admin/employee"
                      ? "nav-link active"
                      : "nav-link"
                  }
                >
                  <i className="nav-icon fas fa-users"></i>
                  <p>Employee</p>
                </NavLink>
              </li>

              <li className="nav-item">
                <NavLink
                  to="/admin/position"
                  className={
                    location.pathname === "/admin/position"
                      ? "nav-link active"
                      : "nav-link"
                  }
                >
                  <i className="nav-icon fas fa-suitcase"></i>
                  <p>Positions</p>
                </NavLink>
              </li>

              <li className="nav-item">
                <NavLink
                  to="/admin/cashadvance"
                  className={
                    location.pathname === "/admin/cashadvance"
                      ? "nav-link active"
                      : "nav-link"
                  }
                >
                  <i className="nav-icon fas fa-money-bill"></i>
                  <p>Cash Advance</p>
                </NavLink>
              </li>

              <li className="nav-item">
                <NavLink
                  to="/admin/leave"
                  className={
                    location.pathname === "/admin/leave"
                      ? "nav-link active"
                      : "nav-link"
                  }
                >
                  <i className="nav-icon fas fa-file-export"></i>
                  <p>Leave</p>
                </NavLink>
              </li>

              <li className="nav-item">
                <NavLink
                  to="/admin/schedule"
                  className={
                    location.pathname === "/admin/schedule"
                      ? "nav-link active"
                      : "nav-link"
                  }
                >
                  <i className="nav-icon fas fa-clock"></i>
                  <p>Schedules</p>
                </NavLink>
              </li>

              <li className="nav-header">Printables</li>

              <li className="nav-item">
                <NavLink
                  to="/admin/payroll"
                  className={
                    location.pathname === "/admin/payroll"
                      ? "nav-link active"
                      : "nav-link"
                  }
                >
                  <i className="nav-icon fas fa-money-check"></i>
                  <p>Payroll</p>
                </NavLink>
              </li>

              <li className="nav-item">
                <NavLink
                  to="/admin/schedulelist"
                  className={
                    location.pathname === "/admin/schedulelist"
                      ? "nav-link active"
                      : "nav-link"
                  }
                >
                  <i className="nav-icon fas fa-clock"></i>
                  <p>Schedules List</p>
                </NavLink>
              </li>
            </ul>
          </nav>
        </div>
      </aside>
    </>
  );
};

export default AdminNavBar;
