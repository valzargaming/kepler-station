#define GLOBAL_PROC	"some_magic_bullshit"
/// A shorthand for the callback datum, [documented here](datum/callback.html)
#define CALLBACK new /datum/callback
#define INVOKE_ASYNC world.ImmediateInvokeAsync
#define CALLBACK_NEW(typepath, args) CALLBACK(GLOBAL_PROC, /proc/___callbacknew, typepath, args)

#ifndef PROC_REF
#define PROC_REF(X) (nameof(.proc/##X))
#endif
#ifndef TYPE_PROC_REF
#define TYPE_PROC_REF(TYPE, X) (nameof(##TYPE.proc/##X))
#endif
#ifndef GLOBAL_PROC_REF
#define GLOBAL_PROC_REF(X) (/proc/##X)
#endif
