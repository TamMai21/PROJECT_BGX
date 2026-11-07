import numpy as np
import math
import cv2

def changeContrast(img):
    try:
        lab = cv2.cvtColor(img, cv2.COLOR_BGR2LAB)
        l_channel, a, b = cv2.split(lab)
        clahe = cv2.createCLAHE(clipLimit=3.0, tileGridSize=(8, 8))
        cl = clahe.apply(l_channel)
        limg = cv2.merge((cl, a, b))
        enhanced_img = cv2.cvtColor(limg, cv2.COLOR_LAB2BGR)
        return enhanced_img
    except Exception:
        return img

def rotate_image(image, angle):
    try:
        if abs(angle) < 0.5:
            return image
        image_center = tuple(np.array(image.shape[1::-1]) / 2)
        rot_mat = cv2.getRotationMatrix2D(image_center, angle, 1.0)
        result = cv2.warpAffine(image, rot_mat, image.shape[1::-1], flags=cv2.INTER_LINEAR)
        return result
    except Exception:
        return image

def compute_skew(src_img, center_thres):
    try:
        if src_img is None or src_img.size == 0:
            return 0.0
        h, w = src_img.shape[:2]
        if h < 5 or w < 5:
            return 0.0

        img = cv2.medianBlur(src_img, 3)
        edges = cv2.Canny(img, threshold1=30, threshold2=100, apertureSize=3, L2gradient=True)
        lines = cv2.HoughLinesP(edges, 1, math.pi / 180, 30, minLineLength=max(10, int(w / 1.5)), maxLineGap=max(5, int(h / 3.0)))
        if lines is None:
            return 0.0

        # Chuẩn hóa lines luôn có dạng (N, 4) tương thích mọi phiên bản OpenCV & NumPy
        lines = lines.reshape(-1, 4)
        if len(lines) == 0:
            return 0.0

        min_line = float('inf')
        min_line_pos = 0
        for i in range(len(lines)):
            x1, y1, x2, y2 = lines[i]
            center_y = (y1 + y2) / 2.0
            if center_thres == 1 and center_y < 7:
                continue
            if center_y < min_line:
                min_line = center_y
                min_line_pos = i

        x1, y1, x2, y2 = lines[min_line_pos]
        ang = np.arctan2(y2 - y1, x2 - x1)
        ang_deg = ang * 180.0 / math.pi
        if math.fabs(ang_deg) <= 30.0:
            return ang_deg
        return 0.0
    except Exception:
        return 0.0

def deskew(src_img, change_cons, center_thres):
    try:
        if src_img is None or src_img.size == 0:
            return src_img
        if change_cons == 1:
            skew = compute_skew(changeContrast(src_img), center_thres)
        else:
            skew = compute_skew(src_img, center_thres)
        return rotate_image(src_img, skew)
    except Exception:
        return src_img
