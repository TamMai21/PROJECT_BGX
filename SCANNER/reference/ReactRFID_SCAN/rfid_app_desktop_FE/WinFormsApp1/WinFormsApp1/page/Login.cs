using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Windows.Forms;

namespace WinFormsApp1
{
    public partial class LoginForm : Form
    {
        private Panel backgroundPanel;
        private Panel loginPanel;
        private Label lblTitle;
        private Label lblSubtitle;
        private Panel panelUsername;
        private TextBox txtUsername;
        private Panel panelPassword;
        private TextBox txtPassword;
        private Button btnShowPassword;
        private Button btnLogin;
        private bool isPasswordVisible = false;

        public LoginForm()
        {
            InitializeComponent();
            CreateModernLoginInterface();
        }

        private void CreateModernLoginInterface()
        {
            // Cấu hình Form chính
            this.Text = "Đăng Nhập Hệ Thống";
            this.Size = new Size(600, 450);
            this.StartPosition = FormStartPosition.CenterScreen;
            this.FormBorderStyle = FormBorderStyle.None;
            this.BackColor = Color.FromArgb(41, 128, 185);

            // Panel background với gradient
            backgroundPanel = new Panel();
            backgroundPanel.Dock = DockStyle.Fill;
            backgroundPanel.Paint += BackgroundPanel_Paint;

            // Panel chứa form đăng nhập
            loginPanel = new Panel();
            loginPanel.Size = new Size(350, 320);
            loginPanel.Location = new Point((this.Width - loginPanel.Width) / 2, (this.Height - loginPanel.Height) / 2);
            loginPanel.BackColor = Color.White;
            loginPanel.Paint += LoginPanel_Paint;

            // Tiêu đề "ĐĂNG NHẬP"
            lblTitle = new Label();
            lblTitle.Text = "ĐĂNG NHẬP";
            lblTitle.Font = new Font("Segoe UI", 20, FontStyle.Bold);
            lblTitle.ForeColor = Color.FromArgb(44, 62, 80);
            lblTitle.Size = new Size(200, 35);
            lblTitle.Location = new Point((loginPanel.Width - lblTitle.Width) / 2, 30);
            lblTitle.TextAlign = ContentAlignment.MiddleCenter;

            // Phụ đề
            lblSubtitle = new Label();
            lblSubtitle.Text = "MÁY TRẠM 01 - MÁ MÁY TRẠM M001";
            lblSubtitle.Font = new Font("Segoe UI", 9, FontStyle.Regular);
            lblSubtitle.ForeColor = Color.FromArgb(127, 140, 141);
            lblSubtitle.Size = new Size(300, 20);
            lblSubtitle.Location = new Point((loginPanel.Width - lblSubtitle.Width) / 2, 75);
            lblSubtitle.TextAlign = ContentAlignment.MiddleCenter;

            // Panel chứa TextBox username
            panelUsername = new Panel();
            panelUsername.Size = new Size(280, 40);
            panelUsername.Location = new Point((loginPanel.Width - panelUsername.Width) / 2, 120);
            panelUsername.BackColor = Color.FromArgb(236, 240, 241);
            panelUsername.Paint += InputPanel_Paint;

            // TextBox tên đăng nhập
            txtUsername = new TextBox();
            txtUsername.Size = new Size(260, 25);
            txtUsername.Location = new Point(10, 8);
            txtUsername.Font = new Font("Segoe UI", 11);
            txtUsername.BorderStyle = BorderStyle.None;
            txtUsername.BackColor = Color.FromArgb(236, 240, 241);
            txtUsername.ForeColor = Color.FromArgb(149, 165, 166);
            txtUsername.Text = "Nhập mã nhân viên";
            txtUsername.GotFocus += TxtUsername_GotFocus;
            txtUsername.LostFocus += TxtUsername_LostFocus;

            // Panel chứa TextBox password
            panelPassword = new Panel();
            panelPassword.Size = new Size(280, 40);
            panelPassword.Location = new Point((loginPanel.Width - panelPassword.Width) / 2, 175);
            panelPassword.BackColor = Color.FromArgb(236, 240, 241);
            panelPassword.Paint += InputPanel_Paint;

            // TextBox mật khẩu
            txtPassword = new TextBox();
            txtPassword.Size = new Size(220, 25);
            txtPassword.Location = new Point(10, 8);
            txtPassword.Font = new Font("Segoe UI", 11);
            txtPassword.BorderStyle = BorderStyle.None;
            txtPassword.BackColor = Color.FromArgb(236, 240, 241);
            txtPassword.ForeColor = Color.FromArgb(149, 165, 166);
            txtPassword.Text = "Nhập mật khẩu";
            txtPassword.UseSystemPasswordChar = false;
            txtPassword.GotFocus += TxtPassword_GotFocus;
            txtPassword.LostFocus += TxtPassword_LostFocus;

            // Button hiển thị/ẩn mật khẩu (icon con mắt)
            btnShowPassword = new Button();
            btnShowPassword.Size = new Size(30, 25);
            btnShowPassword.Location = new Point(240, 8);
            btnShowPassword.BackColor = Color.Transparent;
            btnShowPassword.FlatStyle = FlatStyle.Flat;
            btnShowPassword.FlatAppearance.BorderSize = 0;
            btnShowPassword.Font = new Font("Segoe UI", 12);
            btnShowPassword.Text = "👁";
            btnShowPassword.ForeColor = Color.FromArgb(149, 165, 166);
            btnShowPassword.Cursor = Cursors.Hand;
            btnShowPassword.Click += BtnShowPassword_Click;

            // Button đăng nhập
            btnLogin = new Button();
            btnLogin.Text = "ĐĂNG NHẬP";
            btnLogin.Size = new Size(280, 45);
            btnLogin.Location = new Point((loginPanel.Width - btnLogin.Width) / 2, 240);
            btnLogin.BackColor = Color.FromArgb(52, 152, 219);
            btnLogin.ForeColor = Color.White;
            btnLogin.Font = new Font("Segoe UI", 12, FontStyle.Bold);
            btnLogin.FlatStyle = FlatStyle.Flat;
            btnLogin.FlatAppearance.BorderSize = 0;
            btnLogin.Cursor = Cursors.Hand;
            btnLogin.Paint += BtnLogin_Paint;
            btnLogin.Click += BtnLogin_Click;
            btnLogin.MouseEnter += BtnLogin_MouseEnter;
            btnLogin.MouseLeave += BtnLogin_MouseLeave;

            // Thêm các control vào panel
            panelUsername.Controls.Add(txtUsername);
            panelPassword.Controls.AddRange(new Control[] { txtPassword, btnShowPassword });

            loginPanel.Controls.AddRange(new Control[] {
                lblTitle, lblSubtitle, panelUsername, panelPassword, btnLogin
            });

            backgroundPanel.Controls.Add(loginPanel);
            this.Controls.Add(backgroundPanel);

            // Thêm button đóng
            Button btnClose = new Button();
            btnClose.Text = "✕";
            btnClose.Size = new Size(30, 30);
            btnClose.Location = new Point(this.Width - 35, 5);
            btnClose.BackColor = Color.Transparent;
            btnClose.FlatStyle = FlatStyle.Flat;
            btnClose.FlatAppearance.BorderSize = 0;
            btnClose.Font = new Font("Arial", 12, FontStyle.Bold);
            btnClose.ForeColor = Color.White;
            btnClose.Cursor = Cursors.Hand;
            btnClose.Click += (s, e) => this.Close();
            backgroundPanel.Controls.Add(btnClose);
        }

        // Vẽ background gradient
        private void BackgroundPanel_Paint(object sender, PaintEventArgs e)
        {
            LinearGradientBrush brush = new LinearGradientBrush(
                backgroundPanel.ClientRectangle,
                Color.FromArgb(41, 128, 185),
                Color.FromArgb(109, 213, 250),
                LinearGradientMode.Vertical);

            e.Graphics.FillRectangle(brush, backgroundPanel.ClientRectangle);
            brush.Dispose();
        }

        // Vẽ shadow cho login panel
        private void LoginPanel_Paint(object sender, PaintEventArgs e)
        {
            // Vẽ shadow
            Rectangle shadowRect = new Rectangle(5, 5, loginPanel.Width - 5, loginPanel.Height - 5);
            using (SolidBrush shadowBrush = new SolidBrush(Color.FromArgb(50, 0, 0, 0)))
            {
                e.Graphics.FillRectangle(shadowBrush, shadowRect);
            }

            // Vẽ panel chính
            Rectangle mainRect = new Rectangle(0, 0, loginPanel.Width - 5, loginPanel.Height - 5);
            using (SolidBrush mainBrush = new SolidBrush(Color.White))
            {
                e.Graphics.FillRectangle(mainBrush, mainRect);
            }
        }

        // Vẽ border cho input panel
        private void InputPanel_Paint(object sender, PaintEventArgs e)
        {
            Panel panel = sender as Panel;
            using (Pen borderPen = new Pen(Color.FromArgb(189, 195, 199), 1))
            {
                Rectangle rect = new Rectangle(0, 0, panel.Width - 1, panel.Height - 1);
                e.Graphics.DrawRectangle(borderPen, rect);
            }
        }

        // Vẽ button với gradient
        private void BtnLogin_Paint(object sender, PaintEventArgs e)
        {
            Button btn = sender as Button;
            LinearGradientBrush brush = new LinearGradientBrush(
                btn.ClientRectangle,
                Color.FromArgb(52, 152, 219),
                Color.FromArgb(41, 128, 185),
                LinearGradientMode.Vertical);

            e.Graphics.FillRectangle(brush, btn.ClientRectangle);

            // Vẽ text
            StringFormat sf = new StringFormat();
            sf.Alignment = StringAlignment.Center;
            sf.LineAlignment = StringAlignment.Center;

            e.Graphics.DrawString(btn.Text, btn.Font, Brushes.White, btn.ClientRectangle, sf);
            brush.Dispose();
        }

        // Events cho TextBox Username
        private void TxtUsername_GotFocus(object sender, EventArgs e)
        {
            if (txtUsername.Text == "Nhập mã nhân viên")
            {
                txtUsername.Text = "";
                txtUsername.ForeColor = Color.FromArgb(44, 62, 80);
            }
            panelUsername.BackColor = Color.White;
        }

        private void TxtUsername_LostFocus(object sender, EventArgs e)
        {
            if (string.IsNullOrWhiteSpace(txtUsername.Text))
            {
                txtUsername.Text = "Nhập mã nhân viên";
                txtUsername.ForeColor = Color.FromArgb(149, 165, 166);
            }
            panelUsername.BackColor = Color.FromArgb(236, 240, 241);
        }

        // Events cho TextBox Password
        private void TxtPassword_GotFocus(object sender, EventArgs e)
        {
            if (txtPassword.Text == "Nhập mật khẩu")
            {
                txtPassword.Text = "";
                txtPassword.ForeColor = Color.FromArgb(44, 62, 80);
                if (!isPasswordVisible)
                    txtPassword.UseSystemPasswordChar = true;
            }
            panelPassword.BackColor = Color.White;
        }

        private void TxtPassword_LostFocus(object sender, EventArgs e)
        {
            if (string.IsNullOrWhiteSpace(txtPassword.Text))
            {
                txtPassword.Text = "Nhập mật khẩu";
                txtPassword.ForeColor = Color.FromArgb(149, 165, 166);
                txtPassword.UseSystemPasswordChar = false;
            }
            panelPassword.BackColor = Color.FromArgb(236, 240, 241);
        }

        // Xử lý ẩn/hiện mật khẩu
        private void BtnShowPassword_Click(object sender, EventArgs e)
        {
            if (txtPassword.Text != "Nhập mật khẩu" && !string.IsNullOrWhiteSpace(txtPassword.Text))
            {
                isPasswordVisible = !isPasswordVisible;
                txtPassword.UseSystemPasswordChar = !isPasswordVisible;
                btnShowPassword.Text = isPasswordVisible ? "🙈" : "👁";
            }
        }

        // Hover effect cho button login
        private void BtnLogin_MouseEnter(object sender, EventArgs e)
        {
            btnLogin.BackColor = Color.FromArgb(41, 128, 185);
        }

        private void BtnLogin_MouseLeave(object sender, EventArgs e)
        {
            btnLogin.BackColor = Color.FromArgb(52, 152, 219);
        }

        // Xử lý đăng nhập
        private void BtnLogin_Click(object sender, EventArgs e)
        {
            string username = txtUsername.Text;
            string password = txtPassword.Text;

            // Validation
            if (username == "Nhập mã nhân viên" || string.IsNullOrWhiteSpace(username))
            {
                MessageBox.Show("Vui lòng nhập mã nhân viên!", "Thông báo",
                               MessageBoxButtons.OK, MessageBoxIcon.Warning);
                txtUsername.Focus();
                return;
            }

            if (password == "Nhập mật khẩu" || string.IsNullOrWhiteSpace(password))
            {
                MessageBox.Show("Vui lòng nhập mật khẩu!", "Thông báo",
                               MessageBoxButtons.OK, MessageBoxIcon.Warning);
                txtPassword.Focus();
                return;
            }

            // Demo authentication
            if (username == "admin" && password == "123456")
            {
                MessageBox.Show("Đăng nhập thành công!", "Thành công",
                               MessageBoxButtons.OK, MessageBoxIcon.Information);
                this.DialogResult = DialogResult.OK;
                this.Close();
            }
            else
            {
                MessageBox.Show("Thông tin đăng nhập không chính xác!\nThử: admin / 123456", "Lỗi",
                               MessageBoxButtons.OK, MessageBoxIcon.Error);
                txtPassword.Text = "Nhập mật khẩu";
                txtPassword.ForeColor = Color.FromArgb(149, 165, 166);
                txtPassword.UseSystemPasswordChar = false;
                isPasswordVisible = false;
                btnShowPassword.Text = "👁";
            }
        }

        // Properties để lấy thông tin đăng nhập
        public string Username
        {
            get { return txtUsername.Text == "Nhập mã nhân viên" ? "" : txtUsername.Text; }
        }

        public string Password
        {
            get { return txtPassword.Text == "Nhập mật khẩu" ? "" : txtPassword.Text; }
        }

        // Cho phép kéo thả form
        protected override void OnMouseDown(MouseEventArgs e)
        {
            base.OnMouseDown(e);
            if (e.Button == MouseButtons.Left)
            {
                this.Capture = false;
                const int WM_NCLBUTTONDOWN = 0x00A1;
                const int HTCAPTION = 2;
                Message msg = Message.Create(this.Handle, WM_NCLBUTTONDOWN, new IntPtr(HTCAPTION), IntPtr.Zero);
                this.WndProc(ref msg);
            }
        }
    }
}