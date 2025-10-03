using System;
using System.Windows.Forms;

namespace WinFormsApp1
{
    public partial class Form1 : Form
    {
        public Form1()
        {
            InitializeComponent();
        }

        private void Form1_Load(object sender, EventArgs e)
        {
            // Ẩn Form1 trước khi hiển thị login
            this.Hide();

            // Tạo và hiển thị LoginForm
            LoginForm loginForm = new LoginForm();

            // Hiển thị LoginForm dưới dạng Dialog
            DialogResult result = loginForm.ShowDialog();

            if (result == DialogResult.OK)
            {
                // Đăng nhập thành công, hiển thị Form1
                this.Show();

                // Có thể lấy thông tin user đã đăng nhập
                string loggedInUser = loginForm.Username;
                this.Text = $"Ứng dụng chính - Xin chào: {loggedInUser}";

                MessageBox.Show($"Chào mừng {loggedInUser} đến với hệ thống!",
                               "Đăng nhập thành công",
                               MessageBoxButtons.OK,
                               MessageBoxIcon.Information);
            }
            else
            {
                // User đóng form login, thoát ứng dụng
                Application.Exit();
            }

            // Dispose LoginForm để giải phóng bộ nhớ
            loginForm.Dispose();
        }
    }
}