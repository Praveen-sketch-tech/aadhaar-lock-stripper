const express = require('express');
const multer = require('multer');
const { exec } = require('child_process');
const path = require('path');
const fs = require('fs');
const cors = require('cors');

const app = express();

// Frontend se safely connect karne ke liye CORS open kiya
app.use(cors());
app.use(express.json());

// Temporary files ko handle karne ke liye upload folder path set kiya
const upload = multer({ dest: 'uploads/' });

// Ensure uploads folder exists on the cloud server
if (!fs.existsSync('uploads/')) {
    fs.mkdirSync('uploads/');
}

// ─── ASLI PRODUCTION DECRYPTION ENDPOINT ───
app.post('/api/decrypt-aadhaar', upload.single('pdfFile'), (req, res) => {
    const file = req.file;
    const password = req.body.password;

    if (!file || !password) {
        return res.status(400).json({ error: 'Bhai, file aur password dono milna zaroori hain!' });
    }

    const inputPath = file.path;
    // Nayi file ka naam set kiya jo bina password ke save hogi
    const outputPath = path.join('uploads/', `Unlocked_${Date.now()}.pdf`);

    console.log(`Server received file: ${file.originalname}. Attempting qpdf decryption...`);

    // 🔥 THE REAL BULLETPROOF COMMAND: Jo original quality me encryption layer strip karegi
    const qpdfCommand = `qpdf --password="${password}" --decrypt "${inputPath}" "${outputPath}"`;

    exec(qpdfCommand, (err, stdout, stderr) => {
        // Security Rule: Purani encrypted temporary file ko server se instantly delete karo
        if (fs.existsSync(inputPath)) fs.unlinkSync(inputPath);

        if (err) {
            console.error("qpdf execution standard failure details:", stderr);
            return res.status(500).json({ 
                error: 'Decryption Failed!', 
                details: 'Ya toh generated password galat hai, ya server par qpdf accessible nahi hai.' 
            });
        }

        console.log("PDF Document unlocked successfully via qpdf. Streaming back to client...");

        // Us brand new, bina password wali crystal clear file ka direct browser download return karo
        res.download(outputPath, 'Unlocked_Aadhaar_Original.pdf', (downloadErr) => {
            // Download mukammal hote hi server ki memory saaf karo
            if (fs.existsSync(outputPath)) fs.unlinkSync(outputPath);
        });
    });
});

// Cloud environment ke port configuration ko dynamically map kiya
const PORT = process.env.PORT || 10000;
app.listen(PORT, () => console.log(`🚀 Production Core Engine live on port ${PORT}`));
