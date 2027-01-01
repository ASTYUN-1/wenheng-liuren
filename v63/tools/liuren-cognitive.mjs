#!/usr/bin/env node
// Public local entry. No hidden model execution or caller impersonation.
import {main} from './cognitive-runtime/cli.mjs';
main().catch(error=>{process.stderr.write(JSON.stringify({error:error.code??'CLI_ERROR',message:error.message,details:error.details??{}})+'\n');process.exitCode=1;});
