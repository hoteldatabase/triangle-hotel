// Telebirr Payment Service
// This service handles the integration with Telebirr payment gateway

export interface TelebirrPaymentRequest {
  title: string;
  amount: number;
  redirectUrl?: string;
  notifyUrl?: string;
}

export interface TelebirrPaymentResponse {
  success: boolean;
  prepayId?: string;
  checkoutUrl?: string;
  merchantOrderId?: string;
  message?: string;
  error?: string;
}

export interface TelebirrQueryRequest {
  merchantOrderId: string;
}

export interface TelebirrQueryResponse {
  success: boolean;
  orderStatus?: {
    merch_order_id: string;
    order_status: string;
    trade_status: string;
    payment_order_id: string;
    trans_time: string;
    trans_currency: string;
    total_amount: string;
  };
  error?: string;
}

export interface TelebirrRefundRequest {
  merchantOrderId: string;
  refundAmount: number;
  refundReason?: string;
  notifyUrl?: string;
}

class TelebirrService {
  private baseUrl: string;

  constructor() {
    // Backend API URL
    this.baseUrl = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000';
  }

  private async makeRequest(endpoint: string, data: any): Promise<any> {
    try {
      const response = await fetch(`${this.baseUrl}${endpoint}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });

      const json = await response.json().catch(() => ({}));

      if (!response.ok) {
        const reason = json?.error || json?.message || `HTTP ${response.status}`;
        throw new Error(reason);
      }

      return json;
    } catch (error) {
      console.error('Telebirr API request failed:', error);
      throw error;
    }
  }

  async createOrder(paymentData: TelebirrPaymentRequest): Promise<TelebirrPaymentResponse> {
    try {
      const response = await this.makeRequest('/api/payment/create-order', paymentData);

      if (response.success) {
        return {
          success: true,
          prepayId: response.prepayId,
          checkoutUrl: response.checkoutUrl,
          merchantOrderId: response.merchantOrderId,
        };
      } else {
        return {
          success: false,
          error: response.error || 'Failed to create order',
        };
      }
    } catch (error: any) {
      return {
        success: false,
        error: error?.message || 'Network error occurred',
      };
    }
  }

  async queryOrder(queryData: TelebirrQueryRequest): Promise<TelebirrQueryResponse> {
    try {
      const response = await this.makeRequest('/api/payment/query-order', queryData);

      if (response.success) {
        return {
          success: true,
          orderStatus: response.orderStatus,
        };
      } else {
        return {
          success: false,
          error: response.error || 'Failed to query order',
        };
      }
    } catch (error: any) {
      return {
        success: false,
        error: error?.message || 'Network error during order query',
      };
    }
  }

  async refundOrder(refundData: TelebirrRefundRequest): Promise<{ success: boolean; message: string }> {
    try {
      const response = await this.makeRequest('/api/payment/refund-order', refundData);

      return {
        success: response.success,
        message: response.message || (response.success ? 'Refund processed successfully' : 'Failed to process refund'),
      };
    } catch (error) {
      return {
        success: false,
        message: 'Failed to process refund',
      };
    }
  }

  /**
   * Start payment process by redirecting to checkout URL
   */
  startPayment(checkoutUrl: string): void {
    const anchorEle = document.createElement("a");
    anchorEle.setAttribute("href", checkoutUrl);
    anchorEle.setAttribute("target", "_blank");
    anchorEle.setAttribute("rel", "external");
    anchorEle.style.display = "none";
    document.body.appendChild(anchorEle);
    anchorEle.click();
    document.body.removeChild(anchorEle);
  }

  /**
   * Create order and start payment flow
   */
  async createOrderAndPay(paymentData: TelebirrPaymentRequest): Promise<void> {
    try {
      const result = await this.createOrder(paymentData);
      
      if (result.success && result.checkoutUrl) {
        this.startPayment(result.checkoutUrl);
      } else {
        throw new Error(result.error || 'Failed to create order');
      }
    } catch (error) {
      console.error('Error in payment flow:', error);
      throw error;
    }
  }
}

// Create singleton instance
const telebirrService = new TelebirrService();

export default telebirrService;
