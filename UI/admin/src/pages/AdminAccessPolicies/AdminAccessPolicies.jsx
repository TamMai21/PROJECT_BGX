import React, { useEffect, useState } from 'react';
import { Container, Row, Col, Button, Badge, Modal, Form, InputGroup, Table, Alert } from 'react-bootstrap';
import { Helmet } from 'react-helmet-async';
import { toast } from 'react-toastify';
import {
    fetchAccessPolicies,
    fetchAvailableEndpoints,
    createAccessPolicy,
    updateAccessPolicy,
    addPermissionToRole,
    removePermissionFromRole,
    deleteAccessPolicy
} from '../../services/adminService';
import './AdminAccessPolicies.scss';

const AdminAccessPolicies = () => {
    const [policies, setPolicies] = useState([]);
    const [availableEndpoints, setAvailableEndpoints] = useState([]);
    const [selectedRole, setSelectedRole] = useState('Client');
    const [loading, setLoading] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [categoryFilter, setCategoryFilter] = useState('ALL');

    // Pagination states
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(8);

    // Modals
    const [showAddPermModal, setShowAddPermModal] = useState(false);
    const [showCreateRoleModal, setShowCreateRoleModal] = useState(false);
    const [showEditRoleModal, setShowEditRoleModal] = useState(false);

    // Form states for Add Permission
    const [permTab, setPermTab] = useState('catalog'); // 'catalog' | 'custom'
    const [selectedCatalogEndpoints, setSelectedCatalogEndpoints] = useState([]);
    const [customUrl, setCustomUrl] = useState('');
    const [customDesc, setCustomDesc] = useState('');

    // Form states for Create Role
    const [newRoleName, setNewRoleName] = useState('');
    const [newRoleDesc, setNewRoleDesc] = useState('');
    const [cloneFromRole, setCloneFromRole] = useState('');

    // Form states for Edit Role
    const [editRoleDesc, setEditRoleDesc] = useState('');

    const loadData = async () => {
        try {
            setLoading(true);
            const [policyRes, epRes] = await Promise.all([
                fetchAccessPolicies(),
                fetchAvailableEndpoints()
            ]);

            if (policyRes && (policyRes.EC === 1 || policyRes.data?.EC === 1)) {
                const list = policyRes.DT || policyRes.data?.DT || [];
                setPolicies(list);
                if (list.length > 0 && !list.find(p => p.role === selectedRole)) {
                    setSelectedRole(list[0].role);
                }
            } else {
                toast.error(policyRes?.EM || 'Không thể tải danh sách chính sách phân quyền!');
            }

            if (epRes && (epRes.EC === 1 || epRes.data?.EC === 1)) {
                setAvailableEndpoints(epRes.DT || epRes.data?.DT || []);
            }
        } catch (error) {
            console.error('Lỗi khi tải dữ liệu phân quyền:', error);
            toast.error('Lỗi kết nối khi tải danh sách quyền!');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadData();
    }, []);

    const activePolicy = policies.find(p => p.role === selectedRole) || policies[0] || null;

    // Helper to determine category of an endpoint
    const getEndpointCategory = (url) => {
        const found = availableEndpoints.find(ep => ep.url === url);
        if (found) return found.category;
        if (url.startsWith('/admin/')) return 'Admin';
        if (url.startsWith('/employee/')) return 'Employee';
        if (url.startsWith('/user/')) return 'User';
        if (url.includes('vehicle') || url.includes('register-vehicle')) return 'Vehicle';
        if (url.includes('wallet') || url.includes('transfer')) return 'Wallet';
        if (url.includes('package')) return 'Package';
        if (url.includes('parking')) return 'Parking';
        if (url.includes('chat') || url.includes('support')) return 'Support';
        return 'Auth';
    };

    // Filter permissions for active role
    const getFilteredPermissions = () => {
        if (!activePolicy || !activePolicy.roles) return [];
        return activePolicy.roles.filter(item => {
            const matchSearch = item.url.toLowerCase().includes(searchTerm.toLowerCase()) ||
                (item.description && item.description.toLowerCase().includes(searchTerm.toLowerCase()));
            const category = getEndpointCategory(item.url);
            const matchCat = categoryFilter === 'ALL' || category === categoryFilter;
            return matchSearch && matchCat;
        });
    };

    // Reset current page when filter or role changes
    useEffect(() => {
        setCurrentPage(1);
    }, [selectedRole, searchTerm, categoryFilter, pageSize]);

    // Handle Remove Single Permission
    const handleRemovePermission = async (url) => {
        if (!window.confirm(`Bạn có chắc chắn muốn thu hồi quyền truy cập '${url}' khỏi vai trò '${selectedRole}'?`)) {
            return;
        }

        try {
            setLoading(true);
            const res = await removePermissionFromRole({ role: selectedRole, url });
            if (res && (res.EC === 1 || res.data?.EC === 1)) {
                toast.success(`Đã thu hồi quyền '${url}' thành công!`);
                loadData();
            } else {
                toast.error(res?.EM || res?.data?.EM || 'Không thể thu hồi quyền!');
            }
        } catch (error) {
            toast.error('Lỗi khi thu hồi quyền: ' + error.message);
        } finally {
            setLoading(false);
        }
    };

    // Handle Add Permissions (Catalog or Custom)
    const handleSavePermissions = async () => {
        if (permTab === 'custom') {
            if (!customUrl.trim()) {
                toast.error('Vui lòng nhập đường dẫn URL endpoint!');
                return;
            }
            try {
                setLoading(true);
                const res = await addPermissionToRole({
                    role: selectedRole,
                    url: customUrl.trim(),
                    description: customDesc.trim() || undefined
                });
                if (res && (res.EC === 1 || res.data?.EC === 1)) {
                    toast.success('Đã thêm quyền mới thành công!');
                    setShowAddPermModal(false);
                    setCustomUrl('');
                    setCustomDesc('');
                    loadData();
                } else {
                    toast.error(res?.EM || res?.data?.EM || 'Thêm quyền thất bại!');
                }
            } catch (err) {
                toast.error('Lỗi: ' + err.message);
            } finally {
                setLoading(false);
            }
        } else {
            // Catalog bulk add
            if (selectedCatalogEndpoints.length === 0) {
                toast.error('Vui lòng chọn ít nhất một quyền từ danh mục!');
                return;
            }
            try {
                setLoading(true);
                let successCount = 0;
                for (const url of selectedCatalogEndpoints) {
                    const found = availableEndpoints.find(e => e.url === url);
                    await addPermissionToRole({
                        role: selectedRole,
                        url,
                        description: found?.description
                    });
                    successCount++;
                }
                toast.success(`Đã cấp thành công ${successCount} quyền cho vai trò '${selectedRole}'!`);
                setShowAddPermModal(false);
                setSelectedCatalogEndpoints([]);
                loadData();
            } catch (err) {
                toast.error('Lỗi khi cấp quyền: ' + err.message);
            } finally {
                setLoading(false);
            }
        }
    };

    // Handle Create Role
    const handleCreateRole = async (e) => {
        e.preventDefault();
        if (!newRoleName.trim()) {
            toast.error('Vui lòng nhập tên vai trò mới!');
            return;
        }

        try {
            setLoading(true);
            let initialPermissions = [];
            let initialRoles = [];

            if (cloneFromRole) {
                const source = policies.find(p => p.role === cloneFromRole);
                if (source) {
                    initialPermissions = [...source.permissions];
                    initialRoles = [...source.roles];
                }
            }

            const res = await createAccessPolicy({
                role: newRoleName.trim(),
                description: newRoleDesc.trim() || `Vai trò ${newRoleName.trim()}`,
                permissions: initialPermissions,
                roles: initialRoles
            });

            if (res && (res.EC === 1 || res.data?.EC === 1)) {
                toast.success(`Đã tạo vai trò '${newRoleName.trim()}' thành công!`);
                setShowCreateRoleModal(false);
                setSelectedRole(newRoleName.trim());
                setNewRoleName('');
                setNewRoleDesc('');
                setCloneFromRole('');
                loadData();
            } else {
                toast.error(res?.EM || res?.data?.EM || 'Không thể tạo vai trò mới!');
            }
        } catch (err) {
            toast.error('Lỗi khi tạo vai trò: ' + err.message);
        } finally {
            setLoading(false);
        }
    };

    // Handle Edit Role Description
    const handleSaveEditRole = async (e) => {
        e.preventDefault();
        if (!activePolicy) return;

        try {
            setLoading(true);
            const res = await updateAccessPolicy({
                id: activePolicy._id,
                role: activePolicy.role,
                description: editRoleDesc.trim()
            });

            if (res && (res.EC === 1 || res.data?.EC === 1)) {
                toast.success('Đã cập nhật mô tả vai trò thành công!');
                setShowEditRoleModal(false);
                loadData();
            } else {
                toast.error(res?.EM || res?.data?.EM || 'Cập nhật thất bại!');
            }
        } catch (err) {
            toast.error('Lỗi: ' + err.message);
        } finally {
            setLoading(false);
        }
    };

    // Handle Delete Role
    const handleDeleteRole = async (policy) => {
        if (['Client', 'Admin', 'Employee'].includes(policy.role)) {
            toast.warning(`Vai trò mặc định '${policy.role}' không được phép xóa!`);
            return;
        }

        if (!window.confirm(`Bạn có chắc chắn muốn xóa vai trò '${policy.role}' khỏi hệ thống?`)) {
            return;
        }

        try {
            setLoading(true);
            const res = await deleteAccessPolicy(policy._id);
            if (res && (res.EC === 1 || res.data?.EC === 1)) {
                toast.success(`Đã xóa vai trò '${policy.role}' thành công!`);
                setSelectedRole('Client');
                loadData();
            } else {
                toast.error(res?.EM || res?.data?.EM || 'Xóa vai trò thất bại!');
            }
        } catch (err) {
            toast.error('Lỗi khi xóa: ' + err.message);
        } finally {
            setLoading(false);
        }
    };

    const totalPermissionsAssigned = activePolicy?.permissions?.length || 0;
    const allSystemEndpointsCount = availableEndpoints.length;
    const activePermissionsSet = new Set(activePolicy?.permissions || []);
    const unassignedCatalogEndpoints = availableEndpoints.filter(ep => !activePermissionsSet.has(ep.url));

    const filteredPermissions = getFilteredPermissions();
    const totalFiltered = filteredPermissions.length;
    const isAll = pageSize === 'ALL';
    const effectivePageSize = isAll ? (totalFiltered || 1) : Number(pageSize);
    const totalPages = Math.ceil(totalFiltered / effectivePageSize) || 1;
    const safePage = Math.min(currentPage, totalPages);
    const startIndex = isAll ? 0 : (safePage - 1) * effectivePageSize;
    const paginatedPermissions = isAll ? filteredPermissions : filteredPermissions.slice(startIndex, startIndex + effectivePageSize);

    return (
        <div className="admin-access-policies-page py-4">
            <Helmet>
                <title>Quản Lý Phân Quyền & Chính Sách (Access Policies) - SmartPark IUH</title>
            </Helmet>

            <Container fluid className="px-lg-4 max-width-1400">
                {/* 1. Header & KPI Section */}
                <div className="d-flex align-items-center justify-content-between flex-wrap gap-3 mb-4">
                    <div>
                        <div className="d-flex align-items-center gap-2 mb-1">
                            <h3 className="fw-bold mb-0 text-dark">
                                <i className="fa fa-shield text-primary me-2"></i>
                                Quản Lý Quyền Truy Cập & Phân Quyền (Access Policies)
                            </h3>
                            <Badge bg="primary-subtle" className="text-primary border border-primary-subtle px-2 py-1">
                                RBAC v2.0
                            </Badge>
                        </div>
                        <p className="text-muted small mb-0">
                            Quản trị toàn diện tập quyền (Permissions) và định tuyến (Roles) theo mô hình Role-Based Access Control trong MongoDB `accessPolicies`
                        </p>
                    </div>

                    <div className="d-flex align-items-center gap-2">
                        <Button
                            variant="outline-secondary"
                            className="rounded-3 px-3 py-2 fw-medium d-flex align-items-center gap-2"
                            onClick={loadData}
                            disabled={loading}
                        >
                            <i className={`fa fa-refresh ${loading ? 'fa-spin' : ''}`}></i>
                            <span>Làm mới</span>
                        </Button>
                        <Button
                            variant="primary"
                            className="rounded-3 px-3.5 py-2 fw-bold d-flex align-items-center gap-2 shadow-sm"
                            onClick={() => {
                                setNewRoleName('');
                                setNewRoleDesc('');
                                setCloneFromRole('');
                                setShowCreateRoleModal(true);
                            }}
                        >
                            <i className="fa fa-plus-circle"></i>
                            <span>Thêm vai trò mới</span>
                        </Button>
                    </div>
                </div>

                {/* 2. KPI Cards */}
                <Row className="g-3 mb-4">
                    <Col md={4}>
                        <div className="kpi-card">
                            <div className="kpi-icon bg-primary-subtle text-primary">
                                <i className="fa fa-users"></i>
                            </div>
                            <div>
                                <div className="kpi-value">{policies.length}</div>
                                <div className="kpi-label">Tổng số vai trò (Roles) trong hệ thống</div>
                            </div>
                        </div>
                    </Col>

                    <Col md={4}>
                        <div className="kpi-card">
                            <div className="kpi-icon bg-info-subtle text-info">
                                <i className="fa fa-link"></i>
                            </div>
                            <div>
                                <div className="kpi-value">{allSystemEndpointsCount}</div>
                                <div className="kpi-label">Tổng số Endpoint API hệ thống quản lý</div>
                            </div>
                        </div>
                    </Col>

                    <Col md={4}>
                        <div className="kpi-card">
                            <div className="kpi-icon bg-success-subtle text-success">
                                <i className="fa fa-check-circle"></i>
                            </div>
                            <div>
                                <div className="kpi-value">{totalPermissionsAssigned} quyền</div>
                                <div className="kpi-label">Đang cấp cho vai trò: <strong className="text-primary">{selectedRole}</strong></div>
                            </div>
                        </div>
                    </Col>
                </Row>

                {/* 3. Main Workspace: Roles Sidebar & Permissions Table */}
                <Row className="g-4">
                    {/* Left Column: Roles Navigation */}
                    <Col lg={3}>
                        <div className="role-nav-card">
                            <div className="role-nav-header d-flex align-items-center justify-content-between">
                                <h6 className="fw-bold mb-0 text-dark d-flex align-items-center gap-2">
                                    <i className="fa fa-id-badge text-primary"></i>
                                    Danh Sách Vai Trò ({policies.length})
                                </h6>
                            </div>

                            <div className="role-list">
                                {policies.map((p) => {
                                    const isActive = p.role === selectedRole;
                                    const isDefault = ['Client', 'Admin', 'Employee'].includes(p.role);

                                    return (
                                        <div
                                            key={p._id}
                                            className={`role-item ${isActive ? 'active' : ''}`}
                                            onClick={() => setSelectedRole(p.role)}
                                        >
                                            <div className="d-flex align-items-center justify-content-between">
                                                <div className="d-flex align-items-center gap-2">
                                                    <span className="role-name">{p.role}</span>
                                                    {isDefault && (
                                                        <span className="badge bg-secondary-subtle text-secondary small" style={{ fontSize: '0.65rem' }}>
                                                            Hệ thống
                                                        </span>
                                                    )}
                                                </div>
                                                <span className={`role-perm-count ${isActive ? 'bg-primary text-white' : 'bg-light text-muted'}`}>
                                                    {p.permissions?.length || 0}
                                                </span>
                                            </div>
                                            <div className="role-desc text-truncate">{p.description || 'Chưa có mô tả'}</div>
                                        </div>
                                    );
                                })}
                            </div>

                            <div className="p-3 bg-light border-top">
                                <Alert variant="info" className="small p-2.5 mb-0 rounded-3 border-0">
                                    <i className="fa fa-info-circle me-1"></i>
                                    Mọi thay đổi quyền sẽ tự động đồng bộ vào tài khoản người dùng tương ứng theo thời gian thực.
                                </Alert>
                            </div>
                        </div>
                    </Col>

                    {/* Right Column: Permissions of Active Role */}
                    <Col lg={9}>
                        <div className="policy-detail-card">
                            <div className="policy-detail-header d-flex align-items-center justify-content-between flex-wrap gap-3">
                                <div>
                                    <div className="d-flex align-items-center gap-2">
                                        <h5 className="fw-bold text-dark mb-0">
                                            Quyền hạn của vai trò: <span className="text-primary">{selectedRole}</span>
                                        </h5>
                                        <span className="badge bg-primary text-white rounded-pill px-2.5 py-1 small">
                                            {totalPermissionsAssigned} endpoint
                                        </span>
                                        {activePolicy?.legacyGroupId && (
                                            <span className="text-muted small">
                                                (Group ID: <code>{activePolicy.legacyGroupId}</code>)
                                            </span>
                                        )}
                                    </div>
                                    <p className="text-muted small mb-0 mt-1">
                                        {activePolicy?.description || 'Chưa có mô tả'}
                                    </p>
                                </div>

                                <div className="d-flex align-items-center gap-2">
                                    <Button
                                        variant="outline-primary"
                                        size="sm"
                                        className="rounded-3 px-3 py-1.5 fw-semibold d-flex align-items-center gap-1.5"
                                        onClick={() => {
                                            setEditRoleDesc(activePolicy?.description || '');
                                            setShowEditRoleModal(true);
                                        }}
                                    >
                                        <i className="fa fa-edit"></i>
                                        <span>Sửa vai trò</span>
                                    </Button>

                                    {!['Client', 'Admin', 'Employee'].includes(selectedRole) && (
                                        <Button
                                            variant="outline-danger"
                                            size="sm"
                                            className="rounded-3 px-3 py-1.5 fw-semibold d-flex align-items-center gap-1.5"
                                            onClick={() => handleDeleteRole(activePolicy)}
                                        >
                                            <i className="fa fa-trash-o"></i>
                                            <span>Xóa vai trò</span>
                                        </Button>
                                    )}

                                    <Button
                                        variant="success"
                                        size="sm"
                                        className="rounded-3 px-3 py-1.5 fw-bold d-flex align-items-center gap-1.5 shadow-xs"
                                        onClick={() => {
                                            setSelectedCatalogEndpoints([]);
                                            setCustomUrl('');
                                            setCustomDesc('');
                                            setPermTab('catalog');
                                            setShowAddPermModal(true);
                                        }}
                                    >
                                        <i className="fa fa-plus"></i>
                                        <span>Cấp thêm quyền (API)</span>
                                    </Button>
                                </div>
                            </div>

                            {/* Toolbar: Search & Filter */}
                            <div className="p-3 bg-light border-bottom d-flex align-items-center justify-content-between flex-wrap gap-3">
                                <div className="d-flex align-items-center gap-2 flex-grow-1" style={{ maxWidth: '400px' }}>
                                    <InputGroup size="sm">
                                        <InputGroup.Text className="bg-white border-end-0">
                                            <i className="fa fa-search text-muted"></i>
                                        </InputGroup.Text>
                                        <Form.Control
                                            type="text"
                                            placeholder="Tìm kiếm URL endpoint hoặc mô tả..."
                                            value={searchTerm}
                                            onChange={(e) => setSearchTerm(e.target.value)}
                                            className="border-start-0 bg-white"
                                        />
                                    </InputGroup>
                                </div>

                                <div className="d-flex align-items-center gap-2">
                                    <span className="small text-muted fw-semibold">Phân nhóm:</span>
                                    <Form.Select
                                        size="sm"
                                        value={categoryFilter}
                                        onChange={(e) => setCategoryFilter(e.target.value)}
                                        className="w-auto bg-white rounded-3 fw-medium"
                                    >
                                        <option value="ALL">Tất cả phân nhóm ({activePolicy?.roles?.length || 0})</option>
                                        <option value="Auth">Xác thực & Phiên (Auth)</option>
                                        <option value="User">Người dùng (User)</option>
                                        <option value="Vehicle">Phương tiện & Biển số (Vehicle)</option>
                                        <option value="Parking">Bãi giữ xe (Parking)</option>
                                        <option value="Wallet">Ví & Thanh toán (Wallet)</option>
                                        <option value="Package">Gói cước (Package)</option>
                                        <option value="Employee">Nhân viên soát vé (Employee)</option>
                                        <option value="Admin">Quản trị viên (Admin)</option>
                                        <option value="Support">Hỗ trợ & AI (Support)</option>
                                    </Form.Select>
                                </div>
                            </div>

                            {/* Table of permissions */}
                            <div className="table-responsive">
                                <Table hover className="policy-table align-middle">
                                    <thead>
                                        <tr>
                                            <th style={{ width: '50px' }} className="text-center">STT</th>
                                            <th style={{ width: '330px' }}>Đường dẫn API (URL Endpoint)</th>
                                            <th style={{ width: '120px' }}>Phân nhóm</th>
                                            <th>Mô tả quyền hạn</th>
                                            <th style={{ width: '80px' }} className="text-center">Thao tác</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {paginatedPermissions.length === 0 ? (
                                            <tr>
                                                <td colSpan={5} className="text-center py-4 text-muted">
                                                    <i className="fa fa-search-minus fs-3 mb-2 d-block opacity-50"></i>
                                                    Không tìm thấy quyền nào phù hợp với bộ lọc tìm kiếm!
                                                </td>
                                            </tr>
                                        ) : (
                                            paginatedPermissions.map((roleItem, index) => {
                                                const cat = getEndpointCategory(roleItem.url);
                                                const globalIndex = startIndex + index + 1;

                                                return (
                                                    <tr key={roleItem.url + index}>
                                                        <td className="text-center text-muted small fw-medium">{globalIndex}</td>
                                                        <td>
                                                            <span className="endpoint-url">
                                                                {roleItem.url}
                                                            </span>
                                                        </td>
                                                        <td>
                                                            <span className={`category-badge cat-${cat}`}>
                                                                {cat}
                                                            </span>
                                                        </td>
                                                        <td className="text-dark fw-medium">
                                                            {roleItem.description || (
                                                                <span className="text-muted fst-italic">Chưa có mô tả chi tiết</span>
                                                            )}
                                                        </td>
                                                        <td className="text-center">
                                                            <Button
                                                                variant="outline-danger"
                                                                size="sm"
                                                                className="btn-sm rounded-circle p-1"
                                                                style={{ width: '28px', height: '28px', lineHeight: '14px' }}
                                                                title="Thu hồi quyền này"
                                                                onClick={() => handleRemovePermission(roleItem.url)}
                                                            >
                                                                <i className="fa fa-times small"></i>
                                                            </Button>
                                                        </td>
                                                    </tr>
                                                );
                                            })
                                        )}
                                    </tbody>
                                </Table>
                            </div>

                            {/* Pagination Controls */}
                            <div className="pagination-footer d-flex align-items-center justify-content-between flex-wrap gap-2">
                                <div className="small text-muted">
                                    Hiển thị <strong>{totalFiltered === 0 ? 0 : startIndex + 1}</strong> - <strong>{Math.min(startIndex + paginatedPermissions.length, totalFiltered)}</strong> trên tổng số <strong>{totalFiltered}</strong> quyền
                                </div>

                                <div className="d-flex align-items-center gap-3">
                                    <div className="d-flex align-items-center gap-1.5 small text-muted">
                                        <span>Dòng/trang:</span>
                                        <Form.Select
                                            size="sm"
                                            value={pageSize}
                                            onChange={(e) => setPageSize(e.target.value === 'ALL' ? 'ALL' : Number(e.target.value))}
                                            className="w-auto py-0 px-2 bg-light border rounded-2"
                                            style={{ height: '30px', fontSize: '0.85rem' }}
                                        >
                                            <option value={7}>7</option>
                                            <option value={8}>8</option>
                                            <option value={12}>12</option>
                                            <option value={20}>20</option>
                                            <option value="ALL">Tất cả</option>
                                        </Form.Select>
                                    </div>

                                    {!isAll && totalPages > 1 && (
                                        <div className="d-flex align-items-center gap-1">
                                            <Button
                                                variant="outline-secondary"
                                                size="sm"
                                                className="px-2 py-1 rounded-2"
                                                style={{ height: '30px' }}
                                                disabled={safePage <= 1}
                                                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                                            >
                                                <i className="fa fa-chevron-left small"></i>
                                            </Button>

                                            {Array.from({ length: totalPages }, (_, i) => i + 1)
                                                .filter(p => p === 1 || p === totalPages || Math.abs(p - safePage) <= 1)
                                                .map((pageNum, idx, arr) => {
                                                    const prev = arr[idx - 1];
                                                    return (
                                                        <React.Fragment key={pageNum}>
                                                            {prev && pageNum - prev > 1 && (
                                                                <span className="text-muted px-1 small">...</span>
                                                            )}
                                                            <Button
                                                                variant={safePage === pageNum ? 'primary' : 'outline-light'}
                                                                size="sm"
                                                                className={`px-2.5 py-1 rounded-2 fw-semibold ${safePage !== pageNum ? 'text-dark border' : ''}`}
                                                                style={{ height: '30px', minWidth: '32px' }}
                                                                onClick={() => setCurrentPage(pageNum)}
                                                            >
                                                                {pageNum}
                                                            </Button>
                                                        </React.Fragment>
                                                    );
                                                })}

                                            <Button
                                                variant="outline-secondary"
                                                size="sm"
                                                className="px-2 py-1 rounded-2"
                                                style={{ height: '30px' }}
                                                disabled={safePage >= totalPages}
                                                onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                                            >
                                                <i className="fa fa-chevron-right small"></i>
                                            </Button>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </Col>
                </Row>
            </Container>

            {/* Modal: Thêm Quyền Mới (Add Permission Modal) */}
            <Modal show={showAddPermModal} onHide={() => setShowAddPermModal(false)} size="lg" centered>
                <Modal.Header closeButton className="bg-primary text-white border-0 px-4 py-3">
                    <Modal.Title className="fw-bold fs-5 text-white d-flex align-items-center gap-2">
                        <i className="fa fa-plus-circle"></i>
                        <span>Cấp Quyền Truy Cập Mới Cho Vai Trò: <strong>{selectedRole}</strong></span>
                    </Modal.Title>
                </Modal.Header>

                <Modal.Body className="p-4 bg-white">
                    <div className="d-flex align-items-center gap-2 mb-3 border-bottom pb-2">
                        <Button
                            variant={permTab === 'catalog' ? 'primary' : 'light'}
                            size="sm"
                            className="rounded-pill px-3 fw-semibold"
                            onClick={() => setPermTab('catalog')}
                        >
                            <i className="fa fa-list me-1.5"></i>
                            Chọn từ danh mục hệ thống ({unassignedCatalogEndpoints.length} endpoint chưa cấp)
                        </Button>
                        <Button
                            variant={permTab === 'custom' ? 'primary' : 'light'}
                            size="sm"
                            className="rounded-pill px-3 fw-semibold"
                            onClick={() => setPermTab('custom')}
                        >
                            <i className="fa fa-code me-1.5"></i>
                            Nhập Endpoint tùy biến (Custom URL)
                        </Button>
                    </div>

                    {permTab === 'catalog' ? (
                        <div>
                            <div className="d-flex align-items-center justify-content-between mb-2">
                                <span className="small text-muted fw-semibold">
                                    Đã chọn: <strong className="text-primary">{selectedCatalogEndpoints.length}</strong> quyền
                                </span>
                                {unassignedCatalogEndpoints.length > 0 && (
                                    <Button
                                        variant="link"
                                        size="sm"
                                        className="p-0 text-decoration-none small"
                                        onClick={() => {
                                            if (selectedCatalogEndpoints.length === unassignedCatalogEndpoints.length) {
                                                setSelectedCatalogEndpoints([]);
                                            } else {
                                                setSelectedCatalogEndpoints(unassignedCatalogEndpoints.map(e => e.url));
                                            }
                                        }}
                                    >
                                        {selectedCatalogEndpoints.length === unassignedCatalogEndpoints.length ? 'Bỏ chọn tất cả' : 'Chọn tất cả'}
                                    </Button>
                                )}
                            </div>

                            <div style={{ maxHeight: '350px', overflowY: 'auto' }} className="border rounded-3 p-2 bg-light">
                                {unassignedCatalogEndpoints.length === 0 ? (
                                    <div className="p-4 text-center text-muted">
                                        <i className="fa fa-check-circle text-success fs-3 mb-2 d-block"></i>
                                        Vai trò này đã được cấp toàn bộ các Endpoint có trong danh mục hệ thống!
                                    </div>
                                ) : (
                                    unassignedCatalogEndpoints.map(ep => {
                                        const isChecked = selectedCatalogEndpoints.includes(ep.url);
                                        return (
                                            <div
                                                key={ep.url}
                                                className={`p-2 rounded-2 mb-1.5 d-flex align-items-start gap-2 border bg-white ${isChecked ? 'border-primary' : ''}`}
                                                style={{ cursor: 'pointer' }}
                                                onClick={() => {
                                                    if (isChecked) {
                                                        setSelectedCatalogEndpoints(prev => prev.filter(u => u !== ep.url));
                                                    } else {
                                                        setSelectedCatalogEndpoints(prev => [...prev, ep.url]);
                                                    }
                                                }}
                                            >
                                                <Form.Check
                                                    type="checkbox"
                                                    checked={isChecked}
                                                    onChange={() => {}}
                                                    className="mt-1"
                                                />
                                                <div className="flex-grow-1">
                                                    <div className="d-flex align-items-center gap-2">
                                                        <span className="font-monospace fw-bold text-dark small">{ep.url}</span>
                                                        <span className={`category-badge cat-${ep.category}`}>{ep.category}</span>
                                                    </div>
                                                    <div className="small text-muted">{ep.description}</div>
                                                </div>
                                            </div>
                                        );
                                    })
                                )}
                            </div>
                        </div>
                    ) : (
                        <div>
                            <Form.Group className="mb-3">
                                <Form.Label className="small fw-semibold text-secondary">
                                    Đường dẫn URL Endpoint <span className="text-danger">*</span>
                                </Form.Label>
                                <Form.Control
                                    type="text"
                                    placeholder="VD: /admin/reports/export hoặc /user/settings"
                                    value={customUrl}
                                    onChange={(e) => setCustomUrl(e.target.value)}
                                    className="font-monospace"
                                    required
                                />
                                <Form.Text className="text-muted small">
                                    Phải bắt đầu bằng dấu gạch chéo <code>/</code>.
                                </Form.Text>
                            </Form.Group>

                            <Form.Group className="mb-3">
                                <Form.Label className="small fw-semibold text-secondary">
                                    Mô tả chức năng quyền
                                </Form.Label>
                                <Form.Control
                                    type="text"
                                    placeholder="VD: Cho phép xuất báo cáo thống kê định kỳ"
                                    value={customDesc}
                                    onChange={(e) => setCustomDesc(e.target.value)}
                                />
                            </Form.Group>
                        </div>
                    )}
                </Modal.Body>

                <Modal.Footer className="bg-light border-top p-3 px-4 d-flex justify-content-end gap-2">
                    <Button variant="outline-secondary" className="rounded-3 px-4 fw-medium" onClick={() => setShowAddPermModal(false)} disabled={loading}>
                        Hủy
                    </Button>
                    <Button variant="primary" className="rounded-3 px-4 fw-bold shadow-sm" onClick={handleSavePermissions} disabled={loading}>
                        {loading ? 'Đang xử lý...' : 'Xác Nhận Cấp Quyền'}
                    </Button>
                </Modal.Footer>
            </Modal>

            {/* Modal: Thêm Vai Trò Mới (Create Role Modal) */}
            <Modal show={showCreateRoleModal} onHide={() => setShowCreateRoleModal(false)} centered>
                <Modal.Header closeButton className="bg-primary text-white border-0 px-4 py-3">
                    <Modal.Title className="fw-bold fs-5 text-white d-flex align-items-center gap-2">
                        <i className="fa fa-id-card"></i>
                        <span>Thêm Vai Trò Mới (Role)</span>
                    </Modal.Title>
                </Modal.Header>

                <Form onSubmit={handleCreateRole}>
                    <Modal.Body className="p-4 bg-white">
                        <Form.Group className="mb-3">
                            <Form.Label className="small fw-semibold text-secondary">
                                Tên vai trò (Role Name) <span className="text-danger">*</span>
                            </Form.Label>
                            <Form.Control
                                type="text"
                                placeholder="VD: Security, Auditor, Manager..."
                                value={newRoleName}
                                onChange={(e) => setNewRoleName(e.target.value)}
                                required
                            />
                            <Form.Text className="text-muted small">
                                Tên viết liền hoặc phân tách rõ ràng, không trùng với vai trò sẵn có.
                            </Form.Text>
                        </Form.Group>

                        <Form.Group className="mb-3">
                            <Form.Label className="small fw-semibold text-secondary">
                                Mô tả vai trò
                            </Form.Label>
                            <Form.Control
                                type="text"
                                placeholder="VD: Nhân viên kiểm soát an ninh bãi xe"
                                value={newRoleDesc}
                                onChange={(e) => setNewRoleDesc(e.target.value)}
                            />
                        </Form.Group>

                        <Form.Group className="mb-2">
                            <Form.Label className="small fw-semibold text-secondary">
                                Sao chép quyền từ vai trò sẵn có (Tùy chọn)
                            </Form.Label>
                            <Form.Select
                                value={cloneFromRole}
                                onChange={(e) => setCloneFromRole(e.target.value)}
                            >
                                <option value="">-- Tạo vai trò trống (Không sao chép) --</option>
                                {policies.map(p => (
                                    <option key={p.role} value={p.role}>
                                        Sao chép từ {p.role} ({p.permissions?.length || 0} quyền)
                                    </option>
                                ))}
                            </Form.Select>
                        </Form.Group>
                    </Modal.Body>

                    <Modal.Footer className="bg-light border-top p-3 px-4 d-flex justify-content-end gap-2">
                        <Button variant="outline-secondary" className="rounded-3 px-4 fw-medium" onClick={() => setShowCreateRoleModal(false)} disabled={loading}>
                            Hủy bỏ
                        </Button>
                        <Button variant="primary" type="submit" className="rounded-3 px-4 fw-bold shadow-sm" disabled={loading}>
                            {loading ? 'Đang tạo...' : 'Tạo Vai Trò'}
                        </Button>
                    </Modal.Footer>
                </Form>
            </Modal>

            {/* Modal: Chỉnh Sửa Vai Trò (Edit Role Modal) */}
            <Modal show={showEditRoleModal} onHide={() => setShowEditRoleModal(false)} centered>
                <Modal.Header closeButton className="bg-primary text-white border-0 px-4 py-3">
                    <Modal.Title className="fw-bold fs-5 text-white d-flex align-items-center gap-2">
                        <i className="fa fa-edit"></i>
                        <span>Chỉnh Sửa Vai Trò: <strong>{selectedRole}</strong></span>
                    </Modal.Title>
                </Modal.Header>

                <Form onSubmit={handleSaveEditRole}>
                    <Modal.Body className="p-4 bg-white">
                        <Form.Group className="mb-3">
                            <Form.Label className="small fw-semibold text-secondary">
                                Tên vai trò (Role)
                            </Form.Label>
                            <Form.Control
                                type="text"
                                value={selectedRole}
                                disabled
                                className="bg-light fw-bold"
                            />
                            <Form.Text className="text-muted small">
                                Tên định danh của vai trò trong MongoDB không thể thay đổi để đảm bảo tính toàn vẹn dữ liệu.
                            </Form.Text>
                        </Form.Group>

                        <Form.Group className="mb-2">
                            <Form.Label className="small fw-semibold text-secondary">
                                Mô tả vai trò
                            </Form.Label>
                            <Form.Control
                                as="textarea"
                                rows={3}
                                placeholder="Nhập mô tả vai trò"
                                value={editRoleDesc}
                                onChange={(e) => setEditRoleDesc(e.target.value)}
                            />
                        </Form.Group>
                    </Modal.Body>

                    <Modal.Footer className="bg-light border-top p-3 px-4 d-flex justify-content-end gap-2">
                        <Button variant="outline-secondary" className="rounded-3 px-4 fw-medium" onClick={() => setShowEditRoleModal(false)} disabled={loading}>
                            Hủy bỏ
                        </Button>
                        <Button variant="primary" type="submit" className="rounded-3 px-4 fw-bold shadow-sm" disabled={loading}>
                            {loading ? 'Đang lưu...' : 'Lưu Thay Đổi'}
                        </Button>
                    </Modal.Footer>
                </Form>
            </Modal>
        </div>
    );
};

export default AdminAccessPolicies;

