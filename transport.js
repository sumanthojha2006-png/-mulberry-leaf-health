// transport.js

document.addEventListener("DOMContentLoaded", () => {
  const table = document.querySelector("table");

  // Function to add a new transport request row
  function addTransportRequest(requester, origin, destination, quantity, pickupTime) {
    const cost = quantity * 10; // Example cost calculation: ₹10 per kg

    const row = document.createElement("tr");
    row.innerHTML = `
      <td>${requester}</td>
      <td>${origin}</td>
      <td>${destination}</td>
      <td>${quantity}</td>
      <td>${pickupTime}</td>
      <td>₹${cost}</td>
      <td>Pending</td>
      <td>
        <button class="confirm-btn">Confirm</button>
        <button class="cancel-btn">Cancel</button>
      </td>
    `;

    table.appendChild(row);

    // Button actions
    row.querySelector(".confirm-btn").addEventListener("click", () => {
      row.cells[6].innerText = "Confirmed";
    });

    row.querySelector(".cancel-btn").addEventListener("click", () => {
      row.cells[6].innerText = "Cancelled";
    });
  }

  // Example: auto-add one request for testing
  addTransportRequest("Farmer Ravi", "Mangaluru", "Bengaluru", 100, "2026-05-15 10:00");

  // Later you can connect this to a form submission
  // For example:
  // document.getElementById("pickupForm").addEventListener("submit", (e) => {
  //   e.preventDefault();
  //   const origin = e.target.origin.value;
  //   const destination = e.target.destination.value;
  //   const quantity = parseInt(e.target.quantity.value);
  //   const pickupTime = e.target.pickupTime.value;
  //   addTransportRequest("Farmer", origin, destination, quantity, pickupTime);
  // });
});

