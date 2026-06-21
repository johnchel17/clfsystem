import React, { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import Swal from "sweetalert2";
import {
  ref,
  push,
  set,
  remove,
  onValue,
  database,
  update,
} from "../services/FirebaseService";
import { DataTable } from "simple-datatables";
import "./Swal.css";

import AdminNavBar from "../admincomponents/AdminNavBar";
import AdminFooter from "./AdminFooter";

import { auth } from "../services/FirebaseService";
import { get } from "../services/FirebaseService";
import { useNavigate } from "react-router-dom";

const AdminPosition = () => {
  const [positions, setPosition] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged(async (user) => {
      if (user) {
        const userEmail = user.email;

        // Check if the user is an admin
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

    // Cleanup subscription on unmount
    return () => unsubscribe();
  }, [navigate]);

  const handleAddPosition = async () => {
    const { value: formValues } = await Swal.fire({
      title: "Add New Position",
      html: ` 
                <div class="swal-input-container">
                    <label for="swal-input1" class="swal-label">Position Title</label>
                    <input id="swal-input1" class="swal-input" placeholder="Position title">
                    <label for="swal-input2" class="swal-label">Hourly Rate</label>
                    <input id="swal-input2" class="swal-input" placeholder="Hourly Rate" type="number">
                    <label for="swal-input3" class="swal-label">SSS Contribution</label>
                    <input id="swal-input3" class="swal-input" placeholder="SSS Contribution" type="number">
                    <label for="swal-input4" class="swal-label">PhilHealth Contribution</label>
                    <input id="swal-input4" class="swal-input" placeholder="PhilHealth Contribution" type="number">
                    <label for="swal-input5" class="swal-label">PAGIBIG Contribution</label>
                    <input id="swal-input5" class="swal-input" placeholder="PAGIBIG Contribution" type="number">
                </div>
            `,
      focusConfirm: false,
      showCancelButton: true,
      allowOutsideClick: false,
      customClass: {
        popup: "custom-swal-popup",
        title: "custom-swal-title",
        confirmButton: "custom-swal-confirm-btn",
        cancelButton: "custom-swal-cancel-btn",
        input: "custom-swal-input", // Ensures styles are applied properly
      },
      preConfirm: () => {
        const postitle = document.getElementById("swal-input1").value.trim();
        const poshourly = document.getElementById("swal-input2").value;
        const poscontsss = document.getElementById("swal-input3").value;
        const poscontphil = document.getElementById("swal-input4").value;
        const poscontpag = document.getElementById("swal-input5").value;

        if (
          !postitle ||
          !poshourly ||
          !poscontsss ||
          !poscontphil ||
          !poscontpag
        ) {
          Swal.showValidationMessage("Please fill all required fields.");
          return false;
        }

        return { postitle, poshourly, poscontsss, poscontphil, poscontpag };
      },
    });

    if (formValues) {
      const newPostionRef = ref(database, "position");
      const newPostionId = push(newPostionRef).key;

      await set(ref(database, `PositionData/${newPostionId}`), {
        ...formValues,
      });
      Swal.fire("Added!", "The position has been added.", "success");
    }
  };

  useEffect(() => {
    // Fetch positions from Firebase
    const PositionRef = ref(database, "PositionData");
    const unsubscribePosition = onValue(PositionRef, (snapshot) => {
      const data = snapshot.val();
      const LoadedPosition = data
        ? Object.entries(data).map(([key, value]) => ({ id: key, ...value }))
        : [];
      setPosition(LoadedPosition);
    });

    return () => {
      unsubscribePosition();
    };
  }, []);

  useEffect(() => {
    // Initialize DataTable after positions are updated
    if (positions.length > 0) {
      const table = new DataTable("#positions-table", {
        data: {
          headings: [
            "Position title",
            "Hourly Rate",
            "SSS Contributions",
            "PhilHealth Contributions",
            "PAGIBIG Contributions",
            "Action",
          ],
          data: positions.map((position) => [
            `<p>${position.postitle}</p>`,
            `<p>₱${Number(position.poshourly).toLocaleString()}</p>`, // Formatting the hourly rate with peso sign
            `<p>₱${Number(position.poscontsss).toLocaleString()}</p>`, // Formatting the SSS contribution with peso sign
            `<p>₱${Number(position.poscontphil).toLocaleString()}</p>`, // Formatting the PhilHealth contribution with peso sign
            `<p>₱${Number(position.poscontpag).toLocaleString()}</p>`, // Formatting the PAGIBIG contribution with peso sign
            ` 
                <button onclick="window.updatePosition('${position.id}')" class="btn btn-primary"><i class="fas fa-pen"></i> Edit</button>
                <button onclick="window.deletePosition('${position.id}')" class="btn btn-danger"><i class="fas fa-trash"></i> Delete</button>
                `,
          ]),
        },
        perPage: 10,
      });

      // Assign deleteProduct and updateProduct functions to window object
      window.deletePosition = handleDeletePosition;
      window.updatePosition = (id) => {
        const position = positions.find((p) => p.id === id);
        if (position) {
          handleUpdatePosition(position);
        }
      };

      return () => {
        table.destroy();
      };
    }
  }, [positions]);

  const handleUpdatePosition = async (position) => {
    const { value: formValues } = await Swal.fire({
      title: "Update Position",
      html: ` 
      <div class="swal-input-container">
                    <label for="swal-input1" class="swal-label">Position Title</label>
                    <input id="swal-input1" class="swal-input" placeholder="Position title" value="${position.postitle}">
                    <label for="swal-input1" class="swal-label">Hourly Rate</label>
                    <input id="swal-input2" class="swal-input" placeholder="Hourly Rate" type="number" value="${position.poshourly}">
                    <label for="swal-input1" class="swal-label">SSS Contribution</label>
                    <input id="swal-input3" class="swal-input" placeholder="SSS Contribution" type="number" value="${position.poscontsss}">
                    <label for="swal-input1" class="swal-label">PhilHealth Contribution</label>
                    <input id="swal-input4" class="swal-input" placeholder="PhilHealth Contribution" type="number" value="${position.poscontphil}">
                    <label for="swal-input1" class="swal-label">PAGIBIG Contribution</label>
                    <input id="swal-input5" class="swal-input" placeholder="PAGIBIG Contribution" type="number" value="${position.poscontpag}">
       </div>
      `,
      focusConfirm: false,
      showCancelButton: true,
      allowOutsideClick: false,
      customClass: {
        popup: "custom-swal-popup",
        title: "custom-swal-title",
        confirmButton: "custom-swal-confirm-btn",
        cancelButton: "custom-swal-cancel-btn",
        input: "custom-swal-input", // Ensures styles are applied properly
      },
      preConfirm: () => {
        const postitle = document.getElementById("swal-input1").value.trim();
        const poshourly = document.getElementById("swal-input2").value;
        const poscontsss = document.getElementById("swal-input3").value;
        const poscontphil = document.getElementById("swal-input4").value;
        const poscontpag = document.getElementById("swal-input5").value;

        if (
          !postitle ||
          !poshourly ||
          !poscontsss ||
          !poscontphil ||
          !poscontpag
        ) {
          Swal.showValidationMessage("Please fill all required fields.");
          return false;
        }

        return { postitle, poshourly, poscontsss, poscontphil, poscontpag };
      },
    });

    if (formValues) {
      await update(ref(database, `PositionData/${position.id}`), {
        ...formValues,
      });
      Swal.fire("Updated!", "The position has been updated.", "success");
    }
  };

  const handleDeletePosition = async (id) => {
    await Swal.fire({
      title: "Are you sure?",
      text: "You won't be able to revert this!",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#3085d6",
      cancelButtonColor: "#d33",
      confirmButtonText: "Yes, delete it!",
      allowOutsideClick: false,
    }).then(async (result) => {
      if (result.isConfirmed) {
        await remove(ref(database, `PositionData/${id}`));
        Swal.fire("Deleted!", "The product has been deleted.", "success");
      }
    });
  };

  return (
    <div>
      <AdminNavBar />

      <div className="content-wrapper">
        <section className="content-header">
          <div className="container-fluid">
            <div className="row mb-2">
              <div className="col-sm-6">
                <h1 className="m-0">Position</h1>
              </div>
              <div className="col-sm-6">
                <ol className="breadcrumb float-sm-right">
                  <li className="breadcrumb-item">
                    <a href="#">Home</a>
                  </li>
                  <li className="breadcrumb-item active">Position</li>
                </ol>
              </div>
            </div>
          </div>
        </section>
        <section className="content">
          <div className="container-fluid">
            <div className="row">
              <div className="col-md-12">
                <div className="card">
                  <div className="card-header">
                    <button
                      className="btn btn-success"
                      onClick={handleAddPosition}
                    >
                      <i className="fas fa-plus"></i> Add New Position
                    </button>
                  </div>
                  <div className="card-body">
                    <div className="table-responsive">
                      <table
                        className="table table-bordered"
                        id="positions-table"
                      >
                        <thead>
                          <tr>
                            <th>Position Title</th>
                            <th>Rate per Hour</th>
                            <th>SSS Contribution</th>
                            <th>PhilHealth Contribution</th>
                            <th>PAGIBIG Contribution</th>
                          </tr>
                        </thead>
                        <tbody></tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      <AdminFooter />
    </div>
  );
};

export default AdminPosition;
