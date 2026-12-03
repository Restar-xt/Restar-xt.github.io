"""Browser-only compatibility for Optiland 0.6.0, without LLVM/VTK.

Numba decorators execute their original Python functions without compilation.
This is not a replacement ray tracer. VTK visualization is never imported;
the UI renders the actual coordinates returned by Optiland.
"""
import sys
import types
from importlib.machinery import ModuleSpec


def install_no_jit():
    numba = types.ModuleType("numba")
    numba.__spec__ = ModuleSpec("numba", loader=None)

    def decorator(*args, **kwargs):
        if args and callable(args[0]):
            return args[0]
        return lambda function: function

    numba.jit = decorator
    numba.njit = decorator
    numba.prange = range
    sys.modules["numba"] = numba


install_no_jit()
