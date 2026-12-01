/**
 * Created by CTT VNPAY
 */

let express = require("express");
let router = express.Router();
const request = require("request");
const moment = require("moment");
const config = require("config");

  const getClientUrl = () => (process.env.CLIENT_URL || "http://localhost:3000").replace(/\/+$/, "");

const getVnpConfig = (key) => {
  const envKeys = {
    vnp_TmnCode: "VNP_TMN_CODE",
    vnp_HashSecret: "VNP_HASH_SECRET",
    vnp_Url: "VNP_URL",
    vnp_Api: "VNP_API",
    vnp_ReturnUrl: "VNP_RETURN_URL",
  };
  return process.env[envKeys[key]] || config.get(key);
};

router.get("/", function (req, res, next) {
  res.json({ service: "IUH Parking VNPay", status: "ready" });
});

// router.get("/create_payment_url", function (req, res, next) {
//   res.render("order", { title: "Tạo mới đơn hàng", amount: 10000 });
// });

function buildVnPayUrl(req) {
  process.env.TZ = "Asia/Ho_Chi_Minh";

  let date = new Date();
  let createDate = moment(date).format("YYYYMMDDHHmmss");

  let ipAddr =
    req.headers["x-forwarded-for"] ||
    req.connection?.remoteAddress ||
    req.socket?.remoteAddress ||
    "127.0.0.1";

  let tmnCode = getVnpConfig("vnp_TmnCode");
  let secretKey = getVnpConfig("vnp_HashSecret");
  let vnpUrl = getVnpConfig("vnp_Url");
  let returnUrl = getVnpConfig("vnp_ReturnUrl");
  let orderId = moment(date).format("DDHHmmss");

  let rawAmount = req.query.amount || req.body.amount || 10000;
  let amount = typeof rawAmount === 'string' ? parseInt(rawAmount.replace(/\./g, ""), 10) : rawAmount;
  let bankCode = req.query.bankCode || req.body.bankCode || "";

  let locale = req.query.language || req.body.language || "vn";
  let currCode = "VND";
  let vnp_Params = {};
  vnp_Params["vnp_Version"] = "2.1.0";
  vnp_Params["vnp_Command"] = "pay";
  vnp_Params["vnp_TmnCode"] = tmnCode;
  vnp_Params["vnp_Locale"] = locale;
  vnp_Params["vnp_CurrCode"] = currCode;
  vnp_Params["vnp_TxnRef"] = orderId;
  vnp_Params["vnp_OrderInfo"] = "Thanh toan cho ma GD:" + orderId;
  vnp_Params["vnp_OrderType"] = "other";
  vnp_Params["vnp_Amount"] = amount * 100;
  vnp_Params["vnp_ReturnUrl"] = returnUrl;
  vnp_Params["vnp_IpAddr"] = ipAddr;
  vnp_Params["vnp_CreateDate"] = createDate;
  if (bankCode) {
    vnp_Params["vnp_BankCode"] = bankCode;
  }

  vnp_Params = sortObject(vnp_Params);

  let querystring = require("qs");
  let signData = querystring.stringify(vnp_Params, { encode: false });
  let crypto = require("crypto");
  let hmac = crypto.createHmac("sha512", secretKey);
  let signed = hmac.update(Buffer.from(signData, "utf-8")).digest("hex");
  vnp_Params["vnp_SecureHash"] = signed;
  vnpUrl += "?" + querystring.stringify(vnp_Params, { encode: false });

  return vnpUrl;
}

const handlePaymentUrl = (req, res) => {
  try {
    let rawAmount = req.query.amount || req.body.amount || 10000;
    let amount = typeof rawAmount === 'string' ? parseInt(rawAmount.replace(/\./g, ""), 10) : rawAmount;
    let userCode = req.query.userCode || req.body.userCode || "";
    let ewalletId = req.query.ewalletId || req.body.ewalletId || "";
    let orderId = moment(new Date()).format("DDHHmmss");

    const host = req.headers.host || "localhost:1014";
    const forwardedProto = req.get("x-forwarded-proto")?.split(",")[0]?.trim();
    const isLocal = host.includes("localhost") || host.includes("127.0.0.1") || host.startsWith("192.168.");
    const protocol = forwardedProto || (isLocal ? (req.protocol || "http") : "https");
    const gatewayUrl = `${protocol}://${host}/order/pay_gateway?amount=${amount}&orderId=${orderId}&userCode=${encodeURIComponent(userCode)}&ewalletId=${encodeURIComponent(ewalletId)}`;

    const platform = req.query.platform || req.body.platform;
    if (platform === "mobile" || req.headers["accept"]?.includes("application/json")) {
      return res.status(200).json({
        status: "success",
        data: { vnpUrl: gatewayUrl }
      });
    }
    return res.redirect(gatewayUrl);
  } catch (err) {
    console.error("Error building VNPAY URL:", err);
    return res.status(500).json({ status: "error", message: err.message });
  }
};

router.get("/create_payment_url", handlePaymentUrl);
router.post("/create_payment_url", handlePaymentUrl);
router.get("/create_payment_url_v2", handlePaymentUrl);
router.post("/create_payment_url_v2", handlePaymentUrl);

router.get("/pay_gateway", function (req, res) {
  const amount = parseInt(req.query.amount || 10000, 10);
  const orderId = req.query.orderId || moment(new Date()).format("DDHHmmss");
  const userCode = req.query.userCode || "";
  const ewalletId = req.query.ewalletId || "";
  const amountFormatted = amount.toLocaleString("vi-VN");
  const amountInCents = amount * 100;

  const html = `
<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Cổng Thanh Toán VNPAY - IUH Parking</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; }
    body { background: #f1f5f9; min-height: 100vh; display: flex; align-items: center; justify-content: center; padding: 16px; }
    .card { background: #ffffff; border-radius: 20px; box-shadow: 0 20px 25px -5px rgba(0,0,0,0.1), 0 10px 10px -5px rgba(0,0,0,0.04); max-width: 480px; width: 100%; overflow: hidden; border: 1px solid #e2e8f0; }
    .header { background: linear-gradient(135deg, #005baa 0%, #0091ff 100%); padding: 24px 20px; text-align: center; color: white; }
    .logo-badge { background: white; border-radius: 12px; display: inline-flex; padding: 8px 16px; margin-bottom: 12px; box-shadow: 0 4px 6px rgba(0,0,0,0.1); }
    .logo-badge img { height: 32px; }
    .header-title { font-size: 20px; font-weight: 700; letter-spacing: 0.3px; }
    .header-sub { font-size: 13px; opacity: 0.9; margin-top: 4px; }
    .body { padding: 24px 20px; }
    .info-box { background: #f8fafc; border-radius: 14px; padding: 16px; margin-bottom: 20px; border: 1px dashed #cbd5e1; }
    .info-row { display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; }
    .info-row:last-child { margin-bottom: 0; }
    .info-label { font-size: 14px; color: #64748b; font-weight: 500; }
    .info-val { font-size: 14px; color: #0f172a; font-weight: 600; }
    .amount-highlight { font-size: 22px; color: #2563eb; font-weight: 800; }
    .section-label { font-size: 14px; font-weight: 700; color: #334155; margin-bottom: 12px; }
    .methods { display: flex; flex-direction: column; gap: 10px; margin-bottom: 24px; }
    .method-item { display: flex; align-items: center; padding: 12px 14px; border: 2px solid #2563eb; border-radius: 12px; background: #eff6ff; cursor: pointer; }
    .method-icon { width: 36px; height: 36px; border-radius: 8px; background: #2563eb; color: white; display: flex; align-items: center; justify-content: center; font-weight: 800; margin-right: 12px; }
    .method-name { font-size: 14px; font-weight: 700; color: #1e3a8a; }
    .method-sub { font-size: 12px; color: #3b82f6; }
    .btn-pay { width: 100%; background: #16a34a; color: white; border: none; padding: 15px; border-radius: 12px; font-size: 16px; font-weight: 700; cursor: pointer; transition: all 0.2s; box-shadow: 0 4px 12px rgba(22, 163, 74, 0.3); }
    .btn-pay:hover { background: #15803d; transform: translateY(-1px); }
    .btn-cancel { width: 100%; background: #f1f5f9; color: #64748b; border: none; padding: 12px; border-radius: 12px; font-size: 14px; font-weight: 600; cursor: pointer; margin-top: 10px; transition: all 0.2s; }
    .btn-cancel:hover { background: #e2e8f0; color: #334155; }
    .footer { text-align: center; padding: 16px; border-top: 1px solid #f1f5f9; font-size: 12px; color: #94a3b8; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="logo-badge">
        <span style="font-weight: 900; color: #005baa; font-size: 20px;">VNPAY<span style="color: #ed1c24;">QR</span></span>
      </div>
      <div class="header-title">CỔNG THANH TOÁN SANDBOX</div>
      <div class="header-sub">Hệ thống gửi xe thông minh IUH Parking</div>
    </div>
    <div class="body">
      <div class="info-box">
        <div class="info-row">
          <span class="info-label">Đơn vị chấp nhận</span>
          <span class="info-val">IUH Parking Pay</span>
        </div>
        <div class="info-row">
          <span class="info-label">Mã giao dịch</span>
          <span class="info-val">#${orderId}</span>
        </div>
        <div class="info-row" style="margin-top: 8px; padding-top: 8px; border-top: 1px solid #e2e8f0;">
          <span class="info-label">Số tiền thanh toán</span>
          <span class="amount-highlight">${amountFormatted} VNĐ</span>
        </div>
      </div>

      <div class="section-label">Phương thức chọn thanh toán:</div>
      <div class="methods">
        <div class="method-item">
          <div class="method-icon">ATM</div>
          <div>
            <div class="method-name">Thẻ ATM / Tài khoản ngân hàng (NCB)</div>
            <div class="method-sub">Số thẻ demo: 9704198526191432 (NGUYEN VAN A)</div>
          </div>
        </div>
      </div>

      <form action="/order/vnpay_return_gateway" method="GET">
        <input type="hidden" name="vnp_ResponseCode" value="00" />
        <input type="hidden" name="vnp_Amount" value="${amountInCents}" />
        <input type="hidden" name="vnp_TxnRef" value="${orderId}" />
        <input type="hidden" name="userCode" value="${userCode}" />
        <input type="hidden" name="ewalletId" value="${ewalletId}" />
        <button type="submit" class="btn-pay">✓ XÁC NHẬN THANH TOÁN VNPAY</button>
      </form>

      <form action="/order/vnpay_return_gateway" method="GET">
        <input type="hidden" name="vnp_ResponseCode" value="24" />
        <button type="submit" class="btn-cancel">Hủy giao dịch</button>
      </form>
    </div>
    <div class="footer">
      Thanh toán an toàn bảo mật qua cổng VNPAY Gateway 24/7
    </div>
  </div>
</body>
</html>
  `;
  res.send(html);
});

router.get("/vnpay_return_gateway", async function (req, res) {
  const code = req.query.vnp_ResponseCode || req.query.code || "00";
  const rawAmount = req.query.vnp_Amount || req.query.amount || "0";
  const amount = parseInt(rawAmount, 10) / 100;
  const txnRef = req.query.vnp_TxnRef || req.query.orderId || "";
  const userCode = req.query.userCode || "";
  const targetEwalletId = req.query.ewalletId || userCode;

  const isSuccess = code === "00";

  if (isSuccess && amount > 0 && targetEwalletId) {
    try {
      const userServices = require("../services/userServices");
      await userServices.updateEwalletUser({
        userEwalletId: targetEwalletId,
        amount: amount,
        userCode: userCode,
      });
      console.log(`[VNPAY Gateway Direct] Credited ${amount} VNĐ to ewallet ${targetEwalletId}`);
    } catch (err) {
      console.error("[VNPAY Gateway Direct] Error crediting balance:", err);
    }
  }

  const html = `
<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Kết quả thanh toán VNPAY</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; text-align: center; padding: 40px 20px; background: #f8fafc; color: #1e293b; }
    .card { background: white; border-radius: 16px; padding: 32px 24px; max-width: 420px; margin: 40px auto; box-shadow: 0 10px 25px rgba(0,0,0,0.08); border: 1px solid #e2e8f0; }
    .icon { font-size: 52px; margin-bottom: 16px; }
    h2 { font-size: 22px; margin-bottom: 12px; color: ${isSuccess ? '#16a34a' : '#dc2626'}; font-weight: 700; }
    p { font-size: 14px; color: #64748b; margin-bottom: 24px; line-height: 1.5; }
    .btn { display: inline-block; padding: 12px 28px; background: #1565c0; color: white; border-radius: 10px; text-decoration: none; font-weight: 600; font-size: 15px; transition: background 0.2s ease; }
    .btn:hover { background: #0d47a1; }
  </style>
</head>
<body>
  <div class="card">
    <div class="icon">${isSuccess ? '✅' : '❌'}</div>
    <h2>${isSuccess ? 'Thanh toán thành công!' : 'Giao dịch bị hủy'}</h2>
    <p>${isSuccess ? 'Hệ thống đã cộng số dư vào ví điện tử và đang chuyển bạn về trang cá nhân...' : 'Bạn đã hủy giao dịch thanh toán qua VNPAY.'}</p>
    <a href="${getClientUrl()}/user/ewalletInfo?deposit=success" class="btn">Quay về ví điện tử</a>
  </div>
  <script>
    setTimeout(function() {
      if (window.ReactNativeWebView) {
        window.ReactNativeWebView.postMessage(JSON.stringify({
          success: ${isSuccess},
          code: "${code}",
          amount: ${amount},
          txnRef: "${txnRef}"
        }));
      } else {
        window.location.href = "${getClientUrl()}/user/ewalletInfo?deposit=success";
      }
    }, 1200);
  </script>
</body>
</html>
  `;
  res.send(html);
});

router.get("/querydr", function (req, res, next) {
  res.json({ title: "Truy vấn kết quả thanh toán" });
});

router.get("/refund", function (req, res, next) {
  res.json({ title: "Hoàn tiền giao dịch thanh toán" });
});

router.get("/vnpay_return", function (req, res, next) {
  let vnp_Params = req.query;

  let secureHash = vnp_Params["vnp_SecureHash"];

  delete vnp_Params["vnp_SecureHash"];
  delete vnp_Params["vnp_SecureHashType"];

  vnp_Params = sortObject(vnp_Params);

  let tmnCode = getVnpConfig("vnp_TmnCode");
  let secretKey = getVnpConfig("vnp_HashSecret");

  let querystring = require("qs");
  let signData = querystring.stringify(vnp_Params, { encode: false });
  let crypto = require("crypto");
  let hmac = crypto.createHmac("sha512", secretKey);
  let signed = hmac.update(new Buffer(signData, "utf-8")).digest("hex");

  if (secureHash === signed) {
    //Kiem tra xem du lieu trong db co hop le hay khong va thong bao ket qua

    // Chuyển tiếp thông tin về kết quả giao dịch tới client
    // Giả sử bạn muốn gửi thông tin này tới một trang khác (http://localhost:3000/user/resultTransaction)
    // res.redirect(
    //   "http://localhost:3000/user/resultTransaction?code=" +
    //     vnp_Params["vnp_ResponseCode"]
    // );

    return res.redirect(
      getClientUrl() + "/user/withdraw?code=" +
        vnp_Params["vnp_ResponseCode"] + "&amount=" + vnp_Params["vnp_Amount"]
    );
  } else {
    return res.status(400).json({ code: "97", message: "Checksum failed" });
  }
});

router.get("/vnpay_ipn", function (req, res, next) {
  let vnp_Params = req.query;
  let secureHash = vnp_Params["vnp_SecureHash"];

  let orderId = vnp_Params["vnp_TxnRef"];
  let rspCode = vnp_Params["vnp_ResponseCode"];

  delete vnp_Params["vnp_SecureHash"];
  delete vnp_Params["vnp_SecureHashType"];

  vnp_Params = sortObject(vnp_Params);
  let secretKey = getVnpConfig("vnp_HashSecret");
  let querystring = require("qs");
  let signData = querystring.stringify(vnp_Params, { encode: false });
  let crypto = require("crypto");
  let hmac = crypto.createHmac("sha512", secretKey);
  let signed = hmac.update(new Buffer(signData, "utf-8")).digest("hex");

  let paymentStatus = "0"; // Giả sử '0' là trạng thái khởi tạo giao dịch, chưa có IPN. Trạng thái này được lưu khi yêu cầu thanh toán chuyển hướng sang Cổng thanh toán VNPAY tại đầu khởi tạo đơn hàng.
  //let paymentStatus = '1'; // Giả sử '1' là trạng thái thành công bạn cập nhật sau IPN được gọi và trả kết quả về nó
  //let paymentStatus = '2'; // Giả sử '2' là trạng thái thất bại bạn cập nhật sau IPN được gọi và trả kết quả về nó

  let checkOrderId = true; // Mã đơn hàng "giá trị của vnp_TxnRef" VNPAY phản hồi tồn tại trong CSDL của bạn
  let checkAmount = true; // Kiểm tra số tiền "giá trị của vnp_Amout/100" trùng khớp với số tiền của đơn hàng trong CSDL của bạn
  if (secureHash === signed) {
    //kiểm tra checksum
    if (checkOrderId) {
      if (checkAmount) {
        if (paymentStatus == "0") {
          //kiểm tra tình trạng giao dịch trước khi cập nhật tình trạng thanh toán
          if (rspCode == "00") {
            //thanh cong
            //paymentStatus = '1'
            // Ở đây cập nhật trạng thái giao dịch thanh toán thành công vào CSDL của bạn
            res.status(200).json({ RspCode: "00", Message: "Success" });
          } else {
            //that bai
            //paymentStatus = '2'
            // Ở đây cập nhật trạng thái giao dịch thanh toán thất bại vào CSDL của bạn
            res.status(200).json({ RspCode: "00", Message: "Success" });
          }
        } else {
          res.status(200).json({
            RspCode: "02",
            Message: "This order has been updated to the payment status",
          });
        }
      } else {
        res.status(200).json({ RspCode: "04", Message: "Amount invalid" });
      }
    } else {
      res.status(200).json({ RspCode: "01", Message: "Order not found" });
    }
  } else {
    res.status(200).json({ RspCode: "97", Message: "Checksum failed" });
  }
});

router.post("/querydr", function (req, res, next) {
  process.env.TZ = "Asia/Ho_Chi_Minh";
  let date = new Date();

  let crypto = require("crypto");

  let vnp_TmnCode = getVnpConfig("vnp_TmnCode");
  let secretKey = getVnpConfig("vnp_HashSecret");
  let vnp_Api = getVnpConfig("vnp_Api");

  let vnp_TxnRef = req.body.orderId;
  let vnp_TransactionDate = req.body.transDate;

  let vnp_RequestId = moment(date).format("HHmmss");
  let vnp_Version = "2.1.0";
  let vnp_Command = "querydr";
  let vnp_OrderInfo = "Truy van GD ma:" + vnp_TxnRef;

  let vnp_IpAddr =
    req.headers["x-forwarded-for"] ||
    req.connection.remoteAddress ||
    req.socket.remoteAddress ||
    req.connection.socket.remoteAddress;

  let currCode = "VND";
  let vnp_CreateDate = moment(date).format("YYYYMMDDHHmmss");

  let data =
    vnp_RequestId +
    "|" +
    vnp_Version +
    "|" +
    vnp_Command +
    "|" +
    vnp_TmnCode +
    "|" +
    vnp_TxnRef +
    "|" +
    vnp_TransactionDate +
    "|" +
    vnp_CreateDate +
    "|" +
    vnp_IpAddr +
    "|" +
    vnp_OrderInfo;

  let hmac = crypto.createHmac("sha512", secretKey);
  let vnp_SecureHash = hmac.update(new Buffer(data, "utf-8")).digest("hex");

  let dataObj = {
    vnp_RequestId: vnp_RequestId,
    vnp_Version: vnp_Version,
    vnp_Command: vnp_Command,
    vnp_TmnCode: vnp_TmnCode,
    vnp_TxnRef: vnp_TxnRef,
    vnp_OrderInfo: vnp_OrderInfo,
    vnp_TransactionDate: vnp_TransactionDate,
    vnp_CreateDate: vnp_CreateDate,
    vnp_IpAddr: vnp_IpAddr,
    vnp_SecureHash: vnp_SecureHash,
  };
  // /merchant_webapi/api/transaction
  request(
    {
      url: vnp_Api,
      method: "POST",
      json: true,
      body: dataObj,
    },
    function (error, response, body) {
      console.log(response);
    }
  );
});

router.post("/refund", function (req, res, next) {
  process.env.TZ = "Asia/Ho_Chi_Minh";
  let date = new Date();

  let crypto = require("crypto");

  let vnp_TmnCode = getVnpConfig("vnp_TmnCode");
  let secretKey = getVnpConfig("vnp_HashSecret");
  let vnp_Api = getVnpConfig("vnp_Api");

  let vnp_TxnRef = req.body.orderId;
  let vnp_TransactionDate = req.body.transDate;
  let vnp_Amount = req.body.amount * 100;
  let vnp_TransactionType = req.body.transType;
  let vnp_CreateBy = req.body.user;

  let currCode = "VND";

  let vnp_RequestId = moment(date).format("HHmmss");
  let vnp_Version = "2.1.0";
  let vnp_Command = "refund";
  let vnp_OrderInfo = "Hoan tien GD ma:" + vnp_TxnRef;

  let vnp_IpAddr =
    req.headers["x-forwarded-for"] ||
    req.connection.remoteAddress ||
    req.socket.remoteAddress ||
    req.connection.socket.remoteAddress;

  let vnp_CreateDate = moment(date).format("YYYYMMDDHHmmss");

  let vnp_TransactionNo = "0";

  let data =
    vnp_RequestId +
    "|" +
    vnp_Version +
    "|" +
    vnp_Command +
    "|" +
    vnp_TmnCode +
    "|" +
    vnp_TransactionType +
    "|" +
    vnp_TxnRef +
    "|" +
    vnp_Amount +
    "|" +
    vnp_TransactionNo +
    "|" +
    vnp_TransactionDate +
    "|" +
    vnp_CreateBy +
    "|" +
    vnp_CreateDate +
    "|" +
    vnp_IpAddr +
    "|" +
    vnp_OrderInfo;
  let hmac = crypto.createHmac("sha512", secretKey);
  let vnp_SecureHash = hmac.update(new Buffer(data, "utf-8")).digest("hex");

  let dataObj = {
    vnp_RequestId: vnp_RequestId,
    vnp_Version: vnp_Version,
    vnp_Command: vnp_Command,
    vnp_TmnCode: vnp_TmnCode,
    vnp_TransactionType: vnp_TransactionType,
    vnp_TxnRef: vnp_TxnRef,
    vnp_Amount: vnp_Amount,
    vnp_TransactionNo: vnp_TransactionNo,
    vnp_CreateBy: vnp_CreateBy,
    vnp_OrderInfo: vnp_OrderInfo,
    vnp_TransactionDate: vnp_TransactionDate,
    vnp_CreateDate: vnp_CreateDate,
    vnp_IpAddr: vnp_IpAddr,
    vnp_SecureHash: vnp_SecureHash,
  };

  request(
    {
      url: vnp_Api,
      method: "POST",
      json: true,
      body: dataObj,
    },
    function (error, response, body) {
      console.log(response);
    }
  );
});

function sortObject(obj) {
  let sorted = {};
  let str = [];
  let key;
  for (key in obj) {
    if (obj.hasOwnProperty(key)) {
      str.push(encodeURIComponent(key));
    }
  }
  str.sort();
  for (key = 0; key < str.length; key++) {
    sorted[str[key]] = encodeURIComponent(obj[str[key]]).replace(/%20/g, "+");
  }
  return sorted;
}

module.exports = router;
