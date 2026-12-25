// Hermetic QA & propaganda filming probe for Valgorithms/rigmesh-byond + rigmesh-capture.
// Follows the backward-compatible DirectorHandshake contract:
//   - Reads <run_dir>/request.txt commands
//   - Writes <run_dir>/phase.json, takes/<kind>_<name>.started|done, and result.json
//
// Injected temporarily by rigmesh-byond HermeticBuilder (never included in production builds).

#ifdef KEPLER_RIGMESH_QA_PROBE

/datum/kepler_qa_probe
	var/run_dir = "qa_run"
	var/list/recorded = list()

/datum/kepler_qa_probe/proc/write_phase(phase_name, detail = "")
	var/payload = json_encode(list("phase" = phase_name, "detail" = detail, "time" = world.time))
	var/path = "[run_dir]/phase.json"
	fdel(path)
	text2file(payload, path)

/datum/kepler_qa_probe/proc/run_take(take_name, datum/callback/body)
	var/started_path = "[run_dir]/takes/qa_[take_name].started"
	fdel(started_path)
	text2file("started", started_path)
	var/ok = TRUE
	var/note = "ok"
	try
		if(body)
			body.Invoke()
	catch(var/exception/E)
		ok = FALSE
		note = istype(E) ? "[E.name] ([E.file]:[E.line])" : "[E]"
	var/done_path = "[run_dir]/takes/qa_[take_name].done"
	fdel(done_path)
	text2file(note, done_path)
	recorded += list(list("take" = take_name, "ok" = ok, "note" = note))

/datum/kepler_qa_probe/proc/run_standard_reel()
	write_phase("boot", "KSCC13 QA probe started")
	run_take("stability_bands", CALLBACK(src, PROC_REF(_take_stability_bands)))
	run_take("reality_anchor", CALLBACK(src, PROC_REF(_take_reality_anchor)))
	run_take("bleach_protocol", CALLBACK(src, PROC_REF(_take_bleach_protocol)))
	write_phase("done", "KSCC13 QA probe completed")
	var/all_ok = TRUE
	for(var/list/row in recorded)
		if(!row["ok"])
			all_ok = FALSE
	var/result_path = "[run_dir]/result.json"
	fdel(result_path)
	text2file(json_encode(list("ok" = all_ok, "takes" = recorded)), result_path)

/datum/kepler_qa_probe/proc/_take_stability_bands()
	if(!SSsociostatic)
		CRASH("SSsociostatic missing")
	SSsociostatic.set_manual_value(850, "qa_probe")
	SSsociostatic.set_manual_value(400, "qa_probe")
	SSsociostatic.set_manual_value(180, "qa_probe")

/datum/kepler_qa_probe/proc/_take_reality_anchor()
	var/obj/machinery/kepler/reality_anchor/A = new
	A.set_machine_stat(NONE)
	A.set_power_setting(100)
	A.set_power_setting(0)
	qdel(A)

/datum/kepler_qa_probe/proc/_take_bleach_protocol()
	if(!SSsociostatic)
		CRASH("SSsociostatic missing")
	SSsociostatic.trigger_nuclear_strike("qa_probe")
	SSsociostatic.record_non_romulus_death("qa_target")
	SSsociostatic.trigger_nuclear_launch("qa_probe")

#endif
