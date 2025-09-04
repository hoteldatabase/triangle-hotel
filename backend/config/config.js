module.exports = {
  baseUrl: "https://developerportal.ethiotelebirr.et:38443/apiaccess/payment/gateway",
  fabricAppId: "c4182ef8-9249-458a-985e-06d191f4d505",
  appSecret: "fad0f06383c6297f545876694b974599",
  merchantAppId: "1484026734438407",
  merchantCode: "320442",
  operatorId: "321349",
  webBaseUrl: "https://developerportal.ethiotelebirr.et:38443/payment/web/paygate?",
  notifyUrl: "http://localhost:5000/api/payment/notify",
  redirectUrl: "http://localhost:3000/payment-success",
  otherParams: "&version=1.0&trade_type=Checkout",
  // Set to 'PSS' if Telebirr environment expects RSA-PSS (SHA256withRSAandMGF1). Otherwise leave empty for PKCS#1 v1.5
  signAlgorithm: "",
  publicKey: `-----BEGIN PUBLIC KEY-----
MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAv2XKDp4NbCWeAnoKKUFQ
sNx2KqlUSxLnYE/nQ6UvH0Vcu8wYKmbp47tlUQkLh3lrO8loHPUBneP/JEUi2Po5
byjXmetMlnKhGPniskDJnIzs9kp+NX3FTYBfh1dwxoleG9twegQjI56RBSG/Xfff
07I7BUnO4Aj4H5dslg8RP2NQdrVROqKdqnet2LDFRUBna3vwkGLxSRDaUGgSzKuI
R8gQ4JblF5RdLgNV+1DNGY2xQumSAfx59fqZeVGvHSmK5FWnnKJZiU/7O3P/v9SX
jfo2vJbgaDjbKDg7dpk3lSRyxfWN6IeayPiGPB7pCGSdVOju/yXIx92kSU2WoF1E
vQIDAQAB
-----END PUBLIC KEY-----`,

privateKey: `-----BEGIN PRIVATE KEY-----
MIIEvgIBADANBgkqhkiG9w0BAQEFAASCBKgwggSkAgEAAoIBAQC/ZcoOng1sJZ4C
egopQVCw3HYqqVRLEudgT+dDpS8fRVy7zBgqZunju2VRCQuHeWs7yWgc9QGd4/8k
RSLY+jlvKNeZ60yWcqEY+eKyQMmcjOz2Sn41fcVNgF+HV3DGiV4b23B6BCMjnpEF
Ib9d99/TsjsFSc7gCPgfl2yWDxE/Y1B2tVE6op2qd63YsMVFQGdre/CQYvFJENpQ
aBLMq4hHyBDgluUXlF0uA1X7UM0ZjbFC6ZIB/Hn1+pl5Ua8dKYrkVaecolmJT/s7
c/+/1JeN+ja8luBoONsoODt2mTeVJHLF9Y3oh5rI+IY8HukIZJ1U6O7/JcjH3aRJ
TZagXUS9AgMBAAECggEBALBIBx8JcWFfEDZFwuAWeUQ7+VX3mVx/770kOuNx24HY
t718D/HV0avfKETHqOfA7AQnz42EF1Yd7Rux1ZO0e3unSVRJhMO4linT1XjJ9ScM
ISAColWQHk3wY4va/FLPqG7N4L1w3BBtdjIc0A2zRGLNcFDBlxl/CVDHfcqD3CXd
Lukm/friX6TvnrbTyfAFicYgu0+UtDvfxTL3pRL3u3WTkDvnFK5YXhoazLctNOFr
NiiIpCW6dJ7WRYRXuXhz7C0rENHyBtJ0zura1WD5oDbRZ8ON4v1KV4QofWiTFXJp
bDgZdEeJJmFmt5HIi+Ny3P5n31WwZpRMHGeHrV23//0CgYEA+2/gYjYWOW3JgMDL
X7r8fGPTo1ljkOUHuH98H/a/lE3wnnKKx+2ngRNZX4RfvNG4LLeWTz9plxR2RAqq
OTbX8fj/NA/sS4mru9zvzMY1925FcX3WsWKBgKlLryl0vPScq4ejMLSCmypGz4Vg
LMYZqT4NYIkU2Lo1G1MiDoLy0CcCgYEAwt77exynUhM7AlyjhAA2wSINXLKsdFFF
1u976x9kVhOfmbAutfMJPEQWb2WXaOJQMvMpgg2rU5aVsyEcuHsRH/2zatrxrGqL
qgxaiqPz4ELINIh1iYK/hdRpr1vATHoebOv1wt8/9qxITNKtQTgQbqYci3KV1lPs
OrBAB5S57nsCgYAvw+cagS/jpQmcngOEoh8I+mXgKEET64517DIGWHe4kr3dO+FF
bc5eZPCbhqgxVJ3qUM4LK/7BJq/46RXBXLvVSfohR80Z5INtYuFjQ1xJLveeQcuh
UxdK+95W3kdBBi8lHtVPkVsmYvekwK+ukcuaLSGZbzE4otcn47kajKHYDQKBgDbQ
yIbJ+ZsRw8CXVHu2H7DWJlIUBIS3s+CQ/xeVfgDkhjmSIKGX2to0AOeW+S9MseiT
E/L8a1wY+MUppE2UeK26DLUbH24zjlPoI7PqCJjl0DFOzVlACSXZKV1lfsNEeriC
61/EstZtgezyOkAlSCIH4fGr6tAeTU349Bnt0RtvAoGBAObgxjeH6JGpdLz1BbMj
8xUHuYQkbxNeIPhH29CySn0vfhwg9VxAtIoOhvZeCfnsCRTj9OZjepCeUqDiDSoF
znglrKhfeKUndHjvg+9kiae92iI6qJudPCHMNwP8wMSphkxUqnXFR3lr9A765GA9
80818UWZdrhrjLKtIIZdh+X1
-----END PRIVATE KEY-----`,
};
