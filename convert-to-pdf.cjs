const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');

app.on('ready', async () => {
    const win = new BrowserWindow({ show: false });
    const htmlPath = path.join(__dirname, 'manual.html');

    await win.loadFile(htmlPath);

    const pdfPath = path.join('C:', 'Users', 'kumar', 'Downloads', 'EF_VMS_User_Manual.pdf');

    win.webContents.printToPDF({
        printBackground: true,
        marginsType: 0,
        pageSize: 'A4'
    }).then(data => {
        fs.writeFileSync(pdfPath, data);
        console.log(`PDF saved to: ${pdfPath}`);
        app.quit();
    }).catch(error => {
        console.error('Failed to generate PDF:', error);
        app.quit();
    });
});
