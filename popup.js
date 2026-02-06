document.addEventListener('DOMContentLoaded', updateStatus);
document.getElementById('download-btn').addEventListener('click', downloadCSV);
document.getElementById('clear-btn').addEventListener('click', clearData);

async function updateStatus() {
    const data = await chrome.storage.local.get(['applicants']);
    const count = data.applicants ? data.applicants.length : 0;
    document.getElementById('status').innerText = `Rows: ${count}`;
}

async function downloadCSV() {
    const storage = await chrome.storage.local.get(['applicants']);
    const applicants = storage.applicants || [];

    if (applicants.length === 0) {
        alert("No data to download.");
        return;
    }

    // Headers
    const headers = [
        "Nama", "NoHp", "Usia",
        "Pengalaman1", "Tanggal1",
        "Pengalaman2", "Tanggal2",
        "Pengalaman3", "Tanggal3",
        "Pengalaman4", "Tanggal4",
        "Pengalaman5", "Tanggal5"
    ];

    let csvContent = headers.join(",") + "\n";

    applicants.forEach(row => {
        const values = headers.map(header => {
            let val = row[header] || "";
            // Escape commas and quotes
            val = val.replace(/"/g, '""');
            if (val.includes(",") || val.includes("\n")) {
                val = `"${val}"`;
            }
            return val;
        });
        csvContent += values.join(",") + "\n";
    });

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", "applicants_data.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

async function clearData() {
    if (confirm("Are you sure you want to clear all collected data?")) {
        await chrome.storage.local.set({ applicants: [] });
        updateStatus();
    }
}
