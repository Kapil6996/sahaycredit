import numpy as np
import onnxruntime as ort
import math

sess = ort.InferenceSession("public/model/sahaycredit.onnx")

# Create worst-case feature vector
f = np.zeros((1, 18), dtype=np.float32)

# Features with positive weights -> minimize them
# f[0] upi = 0
# f[1] telecom = 0
# f[2] gst = 0
# f[3] geo = 0
# f[5] incomeNorm = 0
# f[7] occupationCode = 0.65 (Daily Wage is the lowest)
f[0, 7] = 0.65
# f[13] psychoMean = 0
# f[17] aaDataScore = 0

# Features with negative weights -> maximize them (max is 1.0)
f[0, 6] = 1.0   # loanToIncomeRatio
f[0, 14] = 1.0  # rtQ1Norm
f[0, 15] = 1.0  # rtMeanNorm

res = sess.run(None, {"input": f})
raw = res[0][0, 0]
score = round(300 + raw * 600)

print(f"Minimum possible raw output: {raw:.4f}")
print(f"Minimum possible score: {score}")
