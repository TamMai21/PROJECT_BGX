import accessPolicyService from "../services/accessPolicyService";

const getAllPolicies = async (req, res) => {
  try {
    const data = await accessPolicyService.getAllPolicies();
    return res.status(200).json(data);
  } catch (error) {
    console.error("Lỗi controller getAllPolicies:", error);
    return res.status(500).json({ EC: -1, EM: "Lỗi server", DT: [] });
  }
};

const getAvailableEndpoints = async (req, res) => {
  try {
    const data = accessPolicyService.getAvailableEndpoints();
    return res.status(200).json(data);
  } catch (error) {
    console.error("Lỗi controller getAvailableEndpoints:", error);
    return res.status(500).json({ EC: -1, EM: "Lỗi server", DT: [] });
  }
};

const createPolicy = async (req, res) => {
  try {
    const data = await accessPolicyService.createPolicy(req.body);
    return res.status(200).json(data);
  } catch (error) {
    console.error("Lỗi controller createPolicy:", error);
    return res.status(500).json({ EC: -1, EM: "Lỗi server" });
  }
};

const updatePolicy = async (req, res) => {
  try {
    const data = await accessPolicyService.updatePolicy(req.body);
    return res.status(200).json(data);
  } catch (error) {
    console.error("Lỗi controller updatePolicy:", error);
    return res.status(500).json({ EC: -1, EM: "Lỗi server" });
  }
};

const addPermissionToRole = async (req, res) => {
  try {
    const data = await accessPolicyService.addPermissionToRole(req.body);
    return res.status(200).json(data);
  } catch (error) {
    console.error("Lỗi controller addPermissionToRole:", error);
    return res.status(500).json({ EC: -1, EM: "Lỗi server" });
  }
};

const removePermissionFromRole = async (req, res) => {
  try {
    const data = await accessPolicyService.removePermissionFromRole(req.body);
    return res.status(200).json(data);
  } catch (error) {
    console.error("Lỗi controller removePermissionFromRole:", error);
    return res.status(500).json({ EC: -1, EM: "Lỗi server" });
  }
};

const deletePolicy = async (req, res) => {
  try {
    const { id } = req.params;
    const data = await accessPolicyService.deletePolicy(id);
    return res.status(200).json(data);
  } catch (error) {
    console.error("Lỗi controller deletePolicy:", error);
    return res.status(500).json({ EC: -1, EM: "Lỗi server" });
  }
};

export default {
  getAllPolicies,
  getAvailableEndpoints,
  createPolicy,
  updatePolicy,
  addPermissionToRole,
  removePermissionFromRole,
  deletePolicy,
};

