import axios from "axios";
import { API_ENDPOINTS } from "@/services/api-endpoints";

export const AdvanceFrontendService = {
  async getMyAdvances() {
    const res = await axios.get(API_ENDPOINTS.ADVANCES.EMPLOYEE_LIST);
    return res.data?.data || res.data || {};
  },

  async requestAdvance(payload) {
    const res = await axios.post(API_ENDPOINTS.ADVANCES.EMPLOYEE_APPLY, payload);
    return res.data?.data || res.data || {};
  },

  async cancelAdvance(id) {
    const res = await axios.delete(API_ENDPOINTS.ADVANCES.EMPLOYEE_CANCEL(id));
    return res.data?.data || res.data || {};
  },

  async adminGetAdvances(params = {}) {
    const res = await axios.get(API_ENDPOINTS.ADVANCES.ADMIN_LIST, { params });
    return res.data?.data || res.data || {};
  },

  async adminCreateAdvance(payload) {
    const res = await axios.post(API_ENDPOINTS.ADVANCES.ADMIN_CREATE, payload);
    return res.data?.data || res.data || {};
  },

  async adminReviewAdvance(payload) {
    const res = await axios.patch(API_ENDPOINTS.ADVANCES.ADMIN_REVIEW, payload);
    return res.data?.data || res.data || {};
  },
};

