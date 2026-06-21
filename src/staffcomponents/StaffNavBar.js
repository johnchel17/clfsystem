import { NavLink, useNavigate, useLocation } from "react-router-dom";
import React, { useState, useEffect } from "react";
import { getAuth, signOut, onAuthStateChanged } from "firebase/auth";
import { getDatabase, ref, onValue } from "firebase/database";
import Swal from "sweetalert2";

const StaffNavBar = () => {
  const location = useLocation();
  const [userName, setUserName] = useState("");
  const [photoURL, setPhotoURL] = useState("");

  const auth = getAuth();
  const navigate = useNavigate();

  useEffect(() => {
    // Listen for changes in the user's sign-in state
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        // If a user is signed in, update state with their info
        setUserName(user.displayName || "User");
        setPhotoURL(user.photoURL || "assets/img/logo512.png");
      } else {
        // If no user is signed in, redirect to login
        navigate("/");
      }
    });

    // Cleanup the listener when the component unmounts
    return () => unsubscribe();
  }, [auth, navigate]);

  const handleSignOut = () => {
    signOut(auth)
      .then(() => {
        navigate("/"); // Redirect to login page after signing out
      })
      .catch((error) => {
        console.error("Sign-out error:", error);
      });
  };

  return (
    <div>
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
          <NavLink className="brand-link" to="/staff/dashboard">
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
                  <a className="nav-link" onClick={handleSignOut}>
                    <i className="nav-icon fas fa-power-off"></i>
                    <p>Sign Out</p>
                  </a>
                </li>

                <li className="nav-header">My Account</li>

                <li className="nav-item">
                  <NavLink to="/staff/dashboard">
                    <a
                      className={
                        location.pathname === "/staff/dashboard"
                          ? "nav-link active"
                          : "nav-link"
                      }
                    >
                      <i className="nav-icon fas fa-tachometer-alt"></i>
                      <p>Dashboard</p>
                    </a>
                  </NavLink>
                </li>

                <li className="nav-header">Requests</li>

                <li className="nav-item">
                  <NavLink to="/staff/cashadvance">
                    <a
                      className={
                        location.pathname === "/staff/cashadvance"
                          ? "nav-link active"
                          : "nav-link"
                      }
                    >
                      <i className="nav-icon fas fa-money-bill"></i>
                      <p>Cash Advance</p>
                    </a>
                  </NavLink>
                </li>

                <li className="nav-item">
                  <NavLink to="/staff/leave">
                    <a
                      className={
                        location.pathname === "/staff/leave"
                          ? "nav-link active"
                          : "nav-link"
                      }
                    >
                      <i className="nav-icon fas fa-file-export"></i>
                      <p>Leave</p>
                    </a>
                  </NavLink>
                </li>

                <li className="nav-header">Printables</li>

                <li className="nav-item">
                  <NavLink to="/staff/payroll">
                    <a
                      className={
                        location.pathname === "/staff/payroll"
                          ? "nav-link active"
                          : "nav-link"
                      }
                    >
                      <i className="nav-icon fas fa-money-check"></i>
                      <p>Payroll</p>
                    </a>
                  </NavLink>
                </li>
              </ul>
            </nav>
          </div>
        </aside>
      </>
    </div>
  );
};

export default StaffNavBar;
