"""
Generate a minimal valid ONNX model for SahayCredit.

This creates a simple model that:
  - Takes input tensor "input" of shape [1, 18] (float32)
  - Applies a MatMul with learned weights + Add bias
  - Passes through a Sigmoid to clamp output to [0, 1]
  - Outputs tensor "output" of shape [1, 1] (float32)

The weights replicate the JS fallback formula so scores are consistent:
  raw = f[0]*0.28 + f[1]*0.18 + f[3]*0.12 + f[13]*0.22 + f[7]*0.12 + f[5]*0.08
  output = sigmoid(raw * 4 - 2)  →  maps to ~[0.12, 0.88] for typical inputs

This is NOT a trained XGBoost model — it's a stand-in that produces
realistic, deterministic scores from the 18-feature vector.
"""

import numpy as np
import onnx
from onnx import helper, TensorProto, numpy_helper

# ── Weights (18 features → 1 output) ──
# Mimic the fallback formula but pass through sigmoid for [0,1] range
weights = np.zeros((18, 1), dtype=np.float32)
weights[0, 0]  = 0.28 * 4   # upiGranted
weights[1, 0]  = 0.18 * 4   # telecomGranted
weights[3, 0]  = 0.12 * 4   # geoGranted
weights[5, 0]  = 0.08 * 4   # monthlyIncomeNorm
weights[7, 0]  = 0.12 * 4   # occupationCode
weights[13, 0] = 0.22 * 4   # psychoMeanAll
# Small contributions from other features for realism
weights[2, 0]  = 0.04       # gstGranted
weights[6, 0]  = -0.15      # loanToIncomeRatio (negative — higher is worse)
weights[14, 0] = -0.05      # rtQ1Norm (faster is better)
weights[15, 0] = -0.08      # rtMeanNorm (faster is better)
weights[17, 0] = 0.10       # aaDataScore

bias = np.array([-2.0], dtype=np.float32)  # shift so sigmoid centers around 0.5

# ── Build ONNX graph ──
# Initializers (constants baked into the model)
W = numpy_helper.from_array(weights, name="W")
B = numpy_helper.from_array(bias, name="B")

# Nodes
matmul_node = helper.make_node("MatMul", inputs=["input", "W"], outputs=["matmul_out"])
add_node    = helper.make_node("Add", inputs=["matmul_out", "B"], outputs=["add_out"])
sigmoid_node = helper.make_node("Sigmoid", inputs=["add_out"], outputs=["output"])

# Input / Output specs
input_tensor = helper.make_tensor_value_info("input", TensorProto.FLOAT, [1, 18])
output_tensor = helper.make_tensor_value_info("output", TensorProto.FLOAT, [1, 1])

# Graph
graph = helper.make_graph(
    [matmul_node, add_node, sigmoid_node],
    "sahaycredit_scorer",
    [input_tensor],
    [output_tensor],
    initializer=[W, B]
)

# Model
model = helper.make_model(graph, opset_imports=[helper.make_opsetid("", 13)])
model.ir_version = 7
model.producer_name = "sahaycredit-model-gen"
model.doc_string = "SahayCredit scoring model (18-feature → sigmoid → [0,1])"

# Validate and save
onnx.checker.check_model(model)
onnx.save(model, "public/model/sahaycredit.onnx")

print("✅ Model saved to public/model/sahaycredit.onnx")
print(f"   Input:  'input'  shape=[1, 18] float32")
print(f"   Output: 'output' shape=[1, 1]  float32 (sigmoid, [0,1])")

# Quick sanity check
import onnx.reference
ref = onnx.reference.ReferenceEvaluator(model)
# Simulate: all AA on, income=40k, Kirana Owner, moderate psycho
test_input = np.zeros((1, 18), dtype=np.float32)
test_input[0, 0] = 1.0   # upi
test_input[0, 1] = 1.0   # telecom
test_input[0, 3] = 1.0   # geo
test_input[0, 5] = 0.4   # income 40k/100k
test_input[0, 7] = 0.85  # Kirana Owner
test_input[0, 13] = 0.15 # good psycho mean
test_input[0, 17] = 0.9  # high AA score
result = ref.run(None, {"input": test_input})
raw_score = result[0][0, 0]
final_score = round(300 + raw_score * 600)
print(f"   Test:   raw={raw_score:.4f} → score={final_score}")
