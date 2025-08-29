import db from "../models/index";
import bycrypt from "bcryptjs";
import { UserDetail } from "../modelsMongo/UserDetail";


const salt = bycrypt.genSaltSync(10); //hash password

const hasingPassword = (password) => {
  return bycrypt.hashSync(password, salt);
};
const checkPassword = (inputPassword, hashedPassword) => {
  return bycrypt.compareSync(inputPassword, hashedPassword);
};

const forgotPassword = async (data) => {
  // Nhớ sửa lại
  let check = true; //Kiểm tra thông tin khi người dùng nhập vào form quên mật khẩu

  //console.log("run to forgotPassword");

  //   Hàm tạo mật khẩu mới gồm 6 ký tự ngẫu nhiên vừa chữ vừa số
  if (check) {
    const createNewPassword = () => {
      let result = "";
      let characters =
        "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
      let charactersLength = characters.length;
      for (let i = 0; i < 6; i++) {
        result += characters.charAt(
          Math.floor(Math.random() * charactersLength)
        );
      }
      return result;
    };

    // Update mật khẩu mới vào database
    const newPassword = createNewPassword();
    //console.log("new pass", newPassword);

    // Xử lấy mật khẩu mới chưa được
    const hashPassword = hasingPassword(newPassword);
    // Tìm userCode trong mongodb theo mail
    const userDetail = await UserDetail.findOne({ email: data.email });
    // console.log("userDetail", userDetail);

    const result = await db.UserAccount.update(
      { password: hashPassword },
      { where: { userCode: userDetail.userCode } }
    );

    if (result && result[0] === 1) {
      return { EM: "Đã cập nhật mật khẩu mới", EC: 1, DT: newPassword };
    }
    return { EM: "Cập nhật mật khẩu mới thất bại", EC: -1, DT: "" };
  }
};

module.exports = { forgotPassword };
